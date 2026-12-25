/**
 * Guards the number of pages. A PDF that suddenly has more or fewer pages than the last time usually means
 * that something broke in the layout, so a difference has to be accepted by hand before it is published.
 */

/** A small difference needs no explanation: one page, or one page in a hundred. */
export function tolerance(pages: number): number {
  return Math.max(1, Math.round(pages / 100))
}

export interface PageDifference {
  file: string
  expected: number
  pages: number
}

/** The files whose number of pages differs from the baseline by more than the tolerance. A new file passes. */
export function unexplained(baseline: Readonly<Record<string, number>>, counts: Readonly<Record<string, number>>): PageDifference[] {
  return Object.entries(counts)
    .filter(([file, pages]) => baseline[file] !== undefined && Math.abs(pages - baseline[file]) > tolerance(baseline[file]))
    .map(([file, pages]) => ({ file, expected: baseline[file]!, pages }))
}
