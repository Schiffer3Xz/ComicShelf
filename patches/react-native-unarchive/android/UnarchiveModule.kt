package com.unarchive

import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.bridge.WritableNativeArray
import com.facebook.react.bridge.WritableNativeMap
import com.facebook.react.module.annotations.ReactModule
import com.github.junrar.Junrar
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@ReactModule(name = UnarchiveModule.NAME)
class UnarchiveModule(reactContext: ReactApplicationContext) :
  NativeUnarchiveSpec(reactContext) {

  // Module-level concurrency guard
  private val activeExtraction = AtomicBoolean(false)
  
  // Track active job for cancellation
  private val currentJobRef = AtomicReference<Job?>(null)

  override fun getName(): String {
    return NAME
  }

  // Example method
  // See https://reactnative.dev/docs/native-modules-android
  override fun multiply(a: Double, b: Double): Double {
    return a * b
  }

  // Enforce allowed output roots
  private fun isPathAllowed(path: String): Boolean {
    try {
      val file = File(path).canonicalFile
      val canonicalPath = file.path
      
      val allowedRoots = listOf(
        reactApplicationContext.filesDir.canonicalPath,
        reactApplicationContext.cacheDir.canonicalPath,
        reactApplicationContext.getExternalFilesDir(null)?.canonicalPath
      ).filterNotNull()
      
      return allowedRoots.any { root ->
        canonicalPath.startsWith(root)
      }
    } catch (e: Exception) {
      return false
    }
  }

  // Zip-slip sanitization per entry
  private fun isSafeEntryPath(entryPath: String, tempDir: File): File? {
    try {
      val destFile = File(tempDir, entryPath).canonicalFile
      val tempDirCanonical = tempDir.canonicalPath + File.separator
      
      if (!destFile.path.startsWith(tempDirCanonical)) {
        return null
      }
      return destFile
    } catch (e: Exception) {
      return null
    }
  }

  // Atomic move with fallback
  private fun atomicMoveOrFallback(source: File, dest: File): Boolean {
    try {
      // Try atomic move first
      try {
        Files.move(source.toPath(), dest.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
        return true
      } catch (e: UnsupportedOperationException) {
        // Atomic move not supported, use fallback
        debugLog("Atomic move not supported, using fallback strategy")
      } catch (e: Exception) {
        debugLog("Atomic move failed: ${e.message}, trying fallback")
      }
      
      // Fallback: rename-with-backup strategy
      val backupFile = if (dest.exists()) {
        File(dest.parentFile, "${dest.name}.backup.${UUID.randomUUID()}")
      } else null
      
      try {
        // Backup existing destination if it exists
        if (backupFile != null && dest.exists()) {
          if (!dest.renameTo(backupFile)) {
            return false
          }
        }
        
        // Move temp to destination
        if (!source.renameTo(dest)) {
          // Restore backup on failure
          if (backupFile != null && backupFile.exists()) {
            backupFile.renameTo(dest)
          }
          return false
        }
        
        // Delete backup on success
        backupFile?.delete()
        return true
      } catch (e: Exception) {
        // Attempt to restore backup on any error
        if (backupFile != null && backupFile.exists()) {
          try {
            backupFile.renameTo(dest)
          } catch (restoreError: Exception) {
            Log.e(TAG, "Failed to restore backup: ${restoreError.message}")
          }
        }
        throw e
      }
    } catch (e: Exception) {
      Log.e(TAG, "Move operation failed: ${e.message}", e)
      return false
    }
  }

  override fun unarchive(archivePath: String, outputPath: String, promise: Promise) {
    // Immediate busy rejection
    if (!activeExtraction.compareAndSet(false, true)) {
      promise.reject("UNARCHIVE_BUSY", "Another unarchive operation is already in progress")
      return
    }

    // Enforce allowed output roots
    if (!isPathAllowed(outputPath)) {
      activeExtraction.set(false)
      promise.reject("UNARCHIVE_INVALID_PATH", "Output path is outside allowed app directories: $outputPath")
      return
    }

    debugLog("Starting unarchive: $archivePath -> $outputPath")

    // Single-callback guard per invocation
    val cbInvoked = AtomicBoolean(false)
    
    fun resolveOnce(result: WritableMap) {
      if (cbInvoked.compareAndSet(false, true)) {
        CoroutineScope(Dispatchers.Main).launch {
          promise.resolve(result)
        }
      }
    }
    
    fun rejectOnce(code: String, message: String, error: Throwable? = null, userInfo: WritableMap? = null) {
      if (cbInvoked.compareAndSet(false, true)) {
        CoroutineScope(Dispatchers.Main).launch {
          if (userInfo != null) {
            promise.reject(code, message, error, userInfo)
          } else {
            promise.reject(code, message, error)
          }
        }
      }
    }

    // Store job for cancellation
    val job = CoroutineScope(Dispatchers.IO).launch {
      var tempDir: File? = null
      
      // Collect data as POJOs for main-thread conversion
      data class ExtractedFileInfo(val path: String, val name: String, val relativePath: String, val size: Long)
      val extractedFilesList = mutableListOf<ExtractedFileInfo>()
      
      try {
        val archiveFile = File(archivePath)
        if (!archiveFile.exists()) {
          rejectOnce("FILE_NOT_FOUND", "Archive file does not exist: $archivePath")
          return@launch
        }

        // Check for cancellation
        if (!isActive) {
          rejectOnce("UNARCHIVE_CANCELLED", "Unarchive operation cancelled by user")
          return@launch
        }

        // Create temp directory for extraction
        val outputDir = File(outputPath)
        val tempDirName = "unarchive_temp_${UUID.randomUUID()}_${System.currentTimeMillis()}"
        tempDir = File(outputDir.parentFile, tempDirName)
        
        if (!tempDir.mkdirs()) {
          rejectOnce("TEMP_DIR_CREATION_FAILED", "Failed to create temporary directory: ${tempDir.absolutePath}")
          return@launch
        }

        debugLog("Created temp directory: ${tempDir.absolutePath}")

        val extractionDirectory = tempDir ?: throw IllegalStateException("Temporary extraction directory was not created")
        val extension = archiveFile.extension.lowercase()
        if (extension == "cbr" || extension == "rar") {
          Junrar.extract(archiveFile, extractionDirectory)
        } else if (extension == "cbz" || extension == "zip") {
          val seenEntries = mutableSetOf<String>()
          java.util.zip.ZipInputStream(archiveFile.inputStream().buffered(64 * 1024)).use { zip ->
            val buffer = ByteArray(64 * 1024)
            while (true) {
              if (!isActive) throw InterruptedException("Extraction cancelled")
              val entry = zip.nextEntry ?: break
              val target = isSafeEntryPath(entry.name, extractionDirectory)
                ?: throw IllegalArgumentException("Unsafe archive entry: " + entry.name)
              if (entry.isDirectory) {
                if (!target.exists() && !target.mkdirs()) throw java.io.IOException("Cannot create directory")
              } else {
                if (!seenEntries.add(target.canonicalPath)) throw IllegalArgumentException("Duplicate archive entry: " + entry.name)
                target.parentFile?.let { if (!it.exists() && !it.mkdirs()) throw java.io.IOException("Cannot create directory") }
                java.io.BufferedOutputStream(target.outputStream(), buffer.size).use { output ->
                  while (true) {
                    val count = zip.read(buffer)
                    if (count < 0) break
                    output.write(buffer, 0, count)
                  }
                }
              }
              zip.closeEntry()
            }
          }
        } else {
          throw IllegalArgumentException("Unsupported comic archive format")
        }

        fun enumerateFiles(directory: File, result: MutableList<ExtractedFileInfo>) {
          directory.listFiles()?.forEach { item ->
            if (item.isDirectory) enumerateFiles(item, result)
            else result.add(ExtractedFileInfo(item.absolutePath, item.name, extractionDirectory.toPath().relativize(item.toPath()).toString(), item.length()))
          }
        }
        enumerateFiles(extractionDirectory, extractedFilesList)
        if (!isActive) throw InterruptedException("Extraction cancelled")
        if (outputDir.exists()) outputDir.deleteRecursively()
        if (!atomicMoveOrFallback(extractionDirectory, outputDir)) throw java.io.IOException("Could not move extracted archive")

        val finalFilesList = mutableListOf<ExtractedFileInfo>()
        fun collectFinal(directory: File) {
          directory.listFiles()?.forEach { item ->
            if (item.isDirectory) collectFinal(item)
            else finalFilesList.add(ExtractedFileInfo(item.absolutePath, item.name, outputDir.toPath().relativize(item.toPath()).toString(), item.length()))
          }
        }
        collectFinal(outputDir)
        withContext(Dispatchers.Main) {
          val files = WritableNativeArray()
          finalFilesList.forEach { item ->
            val map = WritableNativeMap()
            map.putString("path", item.path)
            map.putString("name", item.name)
            map.putString("relativePath", item.relativePath)
            map.putDouble("size", item.size.toDouble())
            files.pushMap(map)
          }
          val result = WritableNativeMap()
          result.putArray("files", files)
          result.putString("outputPath", outputPath)
          resolveOnce(result)
        }
        
      } catch (e: Exception) {
        Log.e(TAG, "Extraction error: ${e.message}", e)

        // Include partial extraction diagnostics
        val errorInfo = WritableNativeMap()
        errorInfo.putInt("partialFilesCount", extractedFilesList.size)
        if (tempDir != null) {
          errorInfo.putString("tempPath", tempDir.absolutePath)
        }
        
        if (BuildConfig.DEBUG) {
          val partialFiles = WritableNativeArray()
          extractedFilesList.forEach { fileInfo ->
            partialFiles.pushString(fileInfo.relativePath)
          }
          errorInfo.putArray("partialFilesList", partialFiles)
        }
        
        rejectOnce("EXTRACTION_ERROR", "Failed to extract archive: ${e.message}", e, errorInfo)
      } finally {
        // Cleanup temp directory if it still exists
        try {
          tempDir?.let {
            if (it.exists()) {
              debugLog("Cleaning up temp directory: ${it.absolutePath}")
              it.deleteRecursively()
            }
          }
        } catch (e: Exception) {
          Log.e(TAG, "Failed to cleanup temp directory: ${e.message}", e)
        }

        // Release busy lock
        activeExtraction.set(false)
        // Clear job reference
        currentJobRef.set(null)
      }
    }

    // Store job for cancellation
    currentJobRef.set(job)
  }

  // Cancellation API
  override fun cancelUnarchive(promise: Promise) {
    CoroutineScope(Dispatchers.IO).launch {
      try {
        val job = currentJobRef.get()
        if (job == null) {
          withContext(Dispatchers.Main) {
            val result = WritableNativeMap()
            result.putBoolean("cancelled", false)
            promise.resolve(result)
          }
          return@launch
        }

        debugLog("Cancelling active unarchive operation")
        
        // Cancel the job
        job.cancel()
        
        // Wait for cleanup to complete
        job.join()
        
        debugLog("Cancellation completed")
        
        withContext(Dispatchers.Main) {
          val result = WritableNativeMap()
          result.putBoolean("cancelled", true)
          promise.resolve(result)
        }
      } catch (e: Exception) {
        withContext(Dispatchers.Main) {
          promise.reject("CANCELLATION_ERROR", "Failed to cancel unarchive: ${e.message}", e)
        }
      }
    }
  }

  // Debug logging helper
  private fun debugLog(message: String) {
    if (BuildConfig.DEBUG) {
      Log.d(TAG, message)
    }
  }

  companion object {
    const val NAME = "Unarchive"
    private const val TAG = "UnarchiveModule"
  }
}
