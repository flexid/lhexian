import { createLexicon } from '#shared/lexicon/search'
import type { Lexicon } from '#shared/lexicon/search'

/** How many parsed lexicon files the browser keeps in memory. The HTTP cache holds the rest. */
const MAX_FILES_IN_MEMORY = 48

/** Files that are being loaded or have been loaded, most recently used last. */
const files = new Map<string, Promise<unknown>>()
let lexicon: Lexicon | undefined

/**
 * Loads one file of the lexicon. In the browser it is fetched from `/_lexicon/`; while pages are generated
 * it is read from disk, because the static build has no server to ask.
 */
async function loadFile(file: string, baseURL: string): Promise<unknown> {
  const isText = file.endsWith('.txt')
  if (import.meta.server) {
    const { readFile } = await import('node:fs/promises')
    const { join } = await import('node:path')
    const text = await readFile(join(process.cwd(), 'public', '_lexicon', file), 'utf8')
    return isText ? text : JSON.parse(text)
  }
  return await $fetch(`${baseURL}_lexicon/${file}`, { responseType: isText ? 'text' : 'json' })
}

/**
 * The dictionary: exact lookup, search, and the words built with a word.
 * No dictionary data is loaded until one of its methods is called.
 */
export function useLexicon(): Lexicon {
  const baseURL = useRuntimeConfig().app.baseURL

  lexicon ??= createLexicon((file) => {
    const cached = files.get(file)
    if (cached) {
      // Mark as most recently used.
      files.delete(file)
      files.set(file, cached)
      return cached
    }
    const loading = loadFile(file, baseURL)
    files.set(file, loading)
    // A failed load must not stay in the cache, or the visitor could never retry.
    loading.catch(() => files.delete(file))
    if (import.meta.client && files.size > MAX_FILES_IN_MEMORY) {
      const oldest = files.keys().next().value
      if (oldest !== undefined) files.delete(oldest)
    }
    return loading
  })
  return lexicon
}
