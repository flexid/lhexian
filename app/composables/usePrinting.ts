import type { InjectionKey } from 'vue'

/** Set by the layout of the PDFs: what is below it is typeset for paper. */
export const PRINTING: InjectionKey<boolean> = Symbol('printing')

/**
 * True inside a page that is typeset for a PDF. Components use it to leave out what paper cannot do
 * (a button, a folded answer) and to add what only paper has (a page number).
 */
export function usePrinting(): boolean {
  return inject(PRINTING, false)
}
