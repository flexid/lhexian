/** The name of the manifest of the PDFs in one language, inside `public/downloads/`. */
export function manifestFile(language: string): string {
  return `manifest.${language}.json`
}

/** A manifest: what `pnpm build:pdf` built in one language, for the downloads page. */
export interface DownloadsManifest {
  /** The version of the language the files were built from. */
  version: string
  /** The month of the build, written out in the language of the files. */
  date: string
  /** The day of the build, as YYYY-MM-DD. */
  built: string
  /** The language the files are written in. */
  language: string
  /** The fingerprint of the inputs the files were built from. */
  hash: string
  files: DownloadFile[]
}

/** What a file holds. */
export const DOWNLOAD_KINDS = ['manual', 'dictionary', 'combined'] as const
export type DownloadKind = typeof DOWNLOAD_KINDS[number]

export interface DownloadFile {
  kind: DownloadKind
  /** The name of the file in `/downloads/`. */
  file: string
  /** The title of the document, in the language of the file. */
  title: string
  pages: number
  bytes: number
}
