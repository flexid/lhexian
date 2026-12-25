/**
 * The issue forms of the repository, and the links that open one with its fields filled in.
 * The forms themselves are in `.github/ISSUE_TEMPLATE/`; a test keeps the two in step.
 */

/** The forms, by what they are for: the file name and the fields a link may fill in. */
export const ISSUE_FORMS = {
  newWord: { file: 'new-word.yml', fields: ['headword', 'lhx', 'meaning'] },
  improvement: { file: 'improvement.yml', fields: ['headword', 'lhx', 'change'] },
  siteBug: { file: 'site-bug.yml', fields: ['page', 'what'] },
} as const

export type IssueForm = keyof typeof ISSUE_FORMS
export type IssueFormField<F extends IssueForm> = typeof ISSUE_FORMS[F]['fields'][number]

/** The forms in the order the site lists them. */
export const ISSUE_FORM_ORDER: readonly IssueForm[] = ['newWord', 'improvement', 'siteBug']

/**
 * The address that opens a form. `title` sets the title of the issue; every other value fills in the
 * field of that name. Empty values are left out.
 */
export function issueFormUrl<F extends IssueForm>(
  repoUrl: string,
  form: F,
  values: Partial<Record<IssueFormField<F> | 'title', string>> = {},
): string {
  const query = new URLSearchParams({ template: ISSUE_FORMS[form].file })
  for (const [name, value] of Object.entries(values) as [string, string | undefined][]) {
    if (value) query.set(name, value)
  }
  return `${repoUrl}/issues/new?${query}`
}

/** A page of the repository that is not a file: `discussions`, `issues`, `pulls`. */
export function repoPageUrl(repoUrl: string, page: string): string {
  return `${repoUrl}/${page}`
}

/** A file of the repository, as GitHub shows it. */
export function repoFileUrl(repoUrl: string, path: string): string {
  return `${repoUrl}/blob/main/${path}`
}
