const fs = require("node:fs");
const path = require("node:path");

const root = process.cwd();
const dependency = path.join(root, "node_modules", "react-native-unarchive");
const patchRoot = path.join(root, "patches", "react-native-unarchive", "android");
const installedPackage = JSON.parse(
  fs.readFileSync(path.join(dependency, "package.json"), "utf8"),
);

if (installedPackage.version !== "1.1.0") {
  throw new Error(
    `Android archive patch expects react-native-unarchive 1.1.0; found ${installedPackage.version}.`,
  );
}

fs.copyFileSync(
  path.join(patchRoot, "build.gradle"),
  path.join(dependency, "android", "build.gradle"),
);
fs.copyFileSync(
  path.join(patchRoot, "UnarchiveModule.kt"),
  path.join(
    dependency,
    "android",
    "src",
    "main",
    "java",
    "com",
    "unarchive",
    "UnarchiveModule.kt",
  ),
);
