/** The path of the page of a Dutch headword, without the language prefix. */
export function wordPath(headword: string): string {
  return `/word/${encodeURIComponent(headword)}`
}
