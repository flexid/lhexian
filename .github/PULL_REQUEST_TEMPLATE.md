<!-- Thank you. Dutch or English are both fine. -->

## What this changes

<!-- One or two sentences. For a word: the Dutch headword, the Lhexian word and how it is built. -->

## Checklist

- [ ] It follows [the guidelines](https://github.com/flexid/lhexian/blob/main/CONTRIBUTING.md#the-guidelines), the only yardstick for a contribution.
- [ ] For a word: I looked it up. The Dutch headword has no Lhexian word yet (or this is an improvement), and the Lhexian word does not already mean something else.
- [ ] For a change to the grammar or the spelling: it says what changes and why, gives example sentences, and changes `rules.yaml`, the expected results in `tests/fixtures/` and the lesson together.
- [ ] `pnpm lexicon:check` passes for a change to `language/`; `pnpm lint`, `pnpm typecheck` and `pnpm test` pass for a change to code.
- [ ] The commit messages follow `type(scope): subject`.

## Licence

- [ ] I release this contribution under the licence of the files it changes: CC0 for language and texts, 0BSD for code, the existing licence for `language/third-party/`.
