import * as RNFS from "@dr.pogodin/react-native-fs";
import Constants from "expo-constants";

export type ComicPage = {
  name: string;
  path: string;
  uri: string;
};

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);
type DirectoryEntry = {
  name: string;
  path: string;
  isFile: () => boolean;
  isDirectory: () => boolean;
};

type ExtractedFile = Pick<DirectoryEntry, "name" | "path">;

function naturalCompare(a: string, b: string) {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function toNativePath(uri: string) {
  return decodeURIComponent(uri.replace(/^file:\/\//, ""));
}

/** Extracts a CBR or CBZ into its own directory and returns its image pages. */
export async function extrairCBR(arquivoUri: string): Promise<ComicPage[]> {
  if (
    Constants.executionEnvironment === "storeClient" &&
    Constants.appOwnership === "expo"
  ) {
    throw new Error(
      "A leitura de CBR precisa da build de desenvolvimento do ComicShelf; o Expo Go não inclui o extrator nativo.",
    );
  }

  const nomeArquivo = decodeURIComponent(
    arquivoUri.split(/[\\/]/).pop()?.split("?")[0] ?? "comic.cbr",
  );
  const nomeSeguro = nomeArquivo.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_");
  const pastaBiblioteca = `${RNFS.DocumentDirectoryPath}/comicshelf`;
  const pastaDestino = `${pastaBiblioteca}/${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${nomeSeguro}`;
  const caminhoFonte = toNativePath(arquivoUri);

  try {
    if (!(await RNFS.exists(caminhoFonte))) {
      throw new Error("O arquivo CBR selecionado não está acessível.");
    }
    if (!(await RNFS.exists(pastaBiblioteca))) {
      await RNFS.mkdir(pastaBiblioteca);
    }
    const { unarchive } = await import("react-native-unarchive");
    const resultado = await unarchive(caminhoFonte, pastaDestino);

    const uniquePages = new Set<string>();
    const paginas = (resultado.files as ExtractedFile[])
      .filter((arquivo) => {
        const extensao = arquivo.name.split(".").pop()?.toLowerCase();
        return extensao && IMAGE_EXTENSIONS.has(extensao);
      })
      .sort((a, b) => naturalCompare(a.name, b.name))
      .filter((arquivo) => {
        const key = arquivo.path;
        if (uniquePages.has(key)) return false;
        uniquePages.add(key);
        return true;
      })
      .map((arquivo) => ({
        name: arquivo.name,
        path: arquivo.path,
        uri: arquivo.path.startsWith("file://")
          ? arquivo.path
          : `file://${arquivo.path}`,
      }));
    if (paginas.length === 0) await RNFS.unlink(pastaDestino);
    return paginas;
  } catch (erro) {
    if (await RNFS.exists(pastaDestino)) {
      await RNFS.unlink(pastaDestino).catch(() => undefined);
    }
    console.error("Erro ao extrair CBR:", erro);
    throw erro;
  }
}
