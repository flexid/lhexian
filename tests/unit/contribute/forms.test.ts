import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { ISSUE_FORM_ORDER, ISSUE_FORMS, issueFormUrl, repoFileUrl, repoPageUrl } from '../../../shared/contribute/forms.ts'
import type { IssueForm } from '../../../shared/contribute/forms.ts'

const root = join(import.meta.dirname, '../../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const REPO = 'https://example.org/someone/lhexian'

/** The sentence by which a contributor releases a contribution. It is the same wherever it is ticked. */
const LICENCE = 'I release this contribution under the licence of the files it changes: CC0 for language and texts, 0BSD for code, the existing licence for `language/third-party/`.'

interface FormField {
  type: string
  id?: string
  attributes: { options?: (string | { label: string, required?: boolean })[] }
}
interface Form {
  name: string
  labels?: string[]
  body: FormField[]
}

const form = (name: IssueForm) => parse(read(`.github/ISSUE_TEMPLATE/${ISSUE_FORMS[name].file}`)) as Form
const forms = Object.keys(ISSUE_FORMS) as IssueForm[]

describe('links to the issue forms', () => {
  it('opens a form by its file name', () => {
    expect(issueFormUrl(REPO, 'newWord')).toBe(`${REPO}/issues/new?template=new-word.yml`)
  })

  it('fills in the title and the fields, and leaves out what is empty', () => {
    const url = new URL(issueFormUrl(REPO, 'improvement', { title: 'Improve: bier (pjør)', headword: 'bier', lhx: 'pjør', change: '' }))
    expect(Object.fromEntries(url.searchParams)).toEqual({ template: 'improvement.yml', title: 'Improve: bier (pjør)', headword: 'bier', lhx: 'pjør' })
  })

  it('links to a file and to a page of the repository', () => {
    expect(repoFileUrl(REPO, 'CONTRIBUTING.md')).toBe(`${REPO}/blob/main/CONTRIBUTING.md`)
    expect(repoPageUrl(REPO, 'discussions')).toBe(`${REPO}/discussions`)
  })

  it('lists every form on the site', () => {
    expect([...ISSUE_FORM_ORDER].sort()).toEqual([...forms].sort())
  })
})

describe('the issue forms', () => {
  it.each(forms)('%s exists and has the fields a link fills in', (name) => {
    expect(existsSync(join(root, '.github/ISSUE_TEMPLATE', ISSUE_FORMS[name].file))).toBe(true)
    const ids = form(name).body.map(field => field.id).filter(Boolean)
    for (const field of ISSUE_FORMS[name].fields) expect(ids, field).toContain(field)
  })

  it('uses labels that the repository has', () => {
    const labels = (JSON.parse(read('.github/labels.json')) as { name: string }[]).map(label => label.name)
    for (const name of forms) {
      for (const label of form(name).labels ?? []) expect(labels, `${name}: ${label}`).toContain(label)
    }
  })

  it('lists the word classes of the language, in the same order', async () => {
    const { PARTS_OF_SPEECH } = await import('../../../shared/lexicon/types.ts')
    const options = form('newWord').body.find(field => field.id === 'pos')!.attributes.options as string[]
    expect(options.map(option => option.split(' ')[0])).toEqual([...PARTS_OF_SPEECH])
  })
})

describe('the licence condition', () => {
  /** The required checkboxes of a form. */
  const required = (name: IssueForm) => form(name).body
    .filter(field => field.type === 'checkboxes')
    .flatMap(field => field.attributes.options as { label: string, required?: boolean }[])
    .filter(option => option.required)
    .map(option => option.label)

  it('is a required checkbox on the forms that take a contribution', () => {
    expect(required('newWord')).toContain(LICENCE)
    expect(required('improvement')).toContain(LICENCE)
  })

  it('is a checkbox in the pull request template', () => {
    expect(read('.github/PULL_REQUEST_TEMPLATE.md')).toContain(`- [ ] ${LICENCE}`)
  })
})
