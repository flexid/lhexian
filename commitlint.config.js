/**
 * Commit messages follow Conventional Commits: `type(scope): subject`.
 * The scope is optional; when given, it is one of the areas below.
 */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'language', // language data: lexicon, grammar rules, phrases
        'content', // lessons and fixed pages
        'lexicon', // the lexicon pipeline and its validation
        'lhx', // the grammar engine in packages/lhx
        'site', // pages, components, composables
        'theme', // design tokens and styling
        'i18n', // interface languages and messages
        'pdf', // the PDF build
        'secrecy', // the secrecy check
        'ci', // workflows and automation
        'deps', // dependency updates
      ],
    ],
    'subject-case': [2, 'never', ['start-case', 'pascal-case', 'upper-case']],
    'body-max-line-length': [2, 'always', 120],
  },
}
