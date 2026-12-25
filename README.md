# Lhexian

**No one's mother tongue. Yet.**

Lhexian is a constructed language that belongs to everyone. This repository holds the language itself (its words,
its grammar, its phrases and its lessons) and the website that lets you look it up, learn it, practise it and help
build it.

Version 2.0 is a beginning, not a finished language. Anyone may add words, propose changes to the grammar, translate
lessons or fix mistakes. Nobody owns Lhexian and nobody needs permission to use it.

> **Status:** early development. The language data is complete for version 2.0; the website is being built in the
> open, phase by phase. See [Roadmap](#roadmap).

## What Lhexian looks like

```text
¡Hallo. ¿Kwomo stas.                     Hello! How are you?
Jo pokje Lhexian sprablo.                I speak a little Lhexian.
Vandia solzif, mero kalio.               Sunny today, but cold.
¿Tu kofe kwilyas, nay.                   Would you like coffee?
```

A question or exclamation takes one mark only, upside down and in front, and the sentence ends with a plain full
stop. The verb comes last. There is no grammatical gender, no irregular plural, and the verb "to be" is usually left
out. The manual explains the rest in thirteen short chapters, starting with
[Welcome to Lhexian](content/en/manual/01-welcome-to-lhexian.md). The lessons are written in English first, in
[`content/en/manual/`](content/en/manual/), and a test holds every translation against them.

## What is in this repository

| Path | What it is |
|---|---|
| [`language/`](language/) | The source of truth for the language: lexicon, grammar rules, phrases, version |
| [`language/lexicon/core.yaml`](language/lexicon/core.yaml) | The hand-made core vocabulary, one line per word |
| [`language/lexicon/regional.yaml`](language/lexicon/regional.yaml), [`slang.yaml`](language/lexicon/slang.yaml) | Regional words, swearing and loose talk |
| [`language/lexicon/generated/`](language/lexicon/generated/) | The large dictionary, one JSON line per headword. Never edited by hand |
| [`language/lexicon/overrides.yaml`](language/lexicon/overrides.yaml) | Corrections to words in the large dictionary |
| [`language/grammar/rules.yaml`](language/grammar/rules.yaml) | The complete grammar in machine-readable form |
| [`language/phrases/`](language/phrases/) | The phrasebook, the example sentences of the manual and the words for on the way: a selection of first words by theme |
| [`language/meanings/`](language/meanings/) | What the basics mean in other languages than Dutch, one file per language, written by hand |
| [`language/third-party/`](language/third-party/) | Definitions and lookup words from other projects, under their own licences |
| [`content/`](content/) | The manual: one Markdown file per lesson in `content/<language>/manual/`; the pages that only exist in the PDFs in `content/<language>/print/`; the page about contributing, with the guidelines, in `content/<language>/contribute/` |
| [`packages/lhx/`](packages/lhx/) | The grammar engine: conjugation, nouns, numbers, pronunciation, analysis. Plain TypeScript |
| [`shared/`](shared/) | Dictionary lookup and search, the exercises, the flashcards, the rough translator and the layout of a printed dictionary entry: logic shared by the site, the scripts and the tests |
| [`app/`](app/) | The website: pages, components, theme |
| [`i18n/`](i18n/) | The interface languages and their messages: Dutch, English, French, German, Lhexian itself and Spanish. English is the reference; a test holds every other file against it, and every word of the Lhexian one against the language |
| [`scripts/`](scripts/) | Build and validation scripts |
| [`tools/pdf/`](tools/pdf/) | The build of the PDFs: the manual, the dictionary and both in one |
| [`tests/`](tests/) | Unit tests and fixtures, including the expected results for the grammar engine |
| [`.github/`](.github/) | Issue forms, the pull request template, labels and the workflows that check, summarise and deploy |

The dictionary has about 250,000 Dutch headwords. About 41,000 of them also have lookup words in six other languages:
English, French, Italian, Portuguese, Spanish and Swedish.
Those were matched automatically and contain mistakes, so corrections are welcome.

The basics are covered by hand: the core words, the regional words, the words for on the way and the phrasebook
have their meaning in every language the site is written in, in [`language/meanings/`](language/meanings/). That is
what the phrasebook, the flashcards, the exercises and the word lists show, and it is why the dictionary can also be
searched in German. `pnpm lexicon:check` fails when a language misses one of them.

## Getting started

You need [Node.js](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io) (run `corepack enable pnpm` once).

```bash
pnpm install        # install dependencies and set up the git hooks
pnpm dev            # start the site at http://localhost:3000
```

Other commands:

| Command | What it does |
|---|---|
| `pnpm lint` | Checks code style with ESLint (`pnpm lint:fix` repairs what it can) |
| `pnpm typecheck` | Type-checks the whole project |
| `pnpm test` | Runs the unit tests |
| `pnpm test:e2e` | Runs the browser tests against the static site (run `pnpm generate` first) |
| `pnpm lexicon:check` | Validates the language files: schema, spelling rules, duplicates, order |
| `pnpm lexicon:fix` | Puts the word files back in alphabetical order, then validates |
| `pnpm lexicon:build` | Builds the search files of the dictionary into `public/_lexicon/` |
| `pnpm build:pdf` | Builds the PDFs into `public/downloads/` (see [The PDFs](#the-pdfs)) |
| `pnpm generate` | Builds the complete static site into `.output/public` |
| `pnpm site:pack` | Packs that site for the host, with the routing file (see [Deployment](#deployment)) |
| `pnpm check:secrecy` | Runs the secrecy check (see below) |
| `pnpm docs:sync` | Writes the guidelines of the site into `CONTRIBUTING.md` and `CODE_OF_CONDUCT.md` (`pnpm docs:check` only compares) |

The site is fully static: `pnpm generate` produces plain files that any static host can serve. Configuration goes
through environment variables; copy [`.env.example`](.env.example) to `.env` to change them.

## The PDFs

The manual and the dictionary can be downloaded as PDFs. They are not kept in the repository: `pnpm build:pdf` builds
them from the same sources as the site, and the deploy runs it before every publication.

- **The manual** is printed from the lessons. The site has print pages that lay the lessons out on A4 sheets;
  a headless browser (Chromium, through Playwright) turns them into a PDF. Run
  `pnpm exec playwright install chromium` once to get that browser.
- **The dictionary** has a quarter of a million entries, too many for a browser. Its pages are drawn directly:
  five columns of very small print, with compounds listed under their first part.
- **Both in one** has page numbers that run on from the manual into the dictionary.

The build checks its own work and publishes nothing when a check fails: no page may overflow, every word that is
printed as Lhexian must be known to the dictionary or the grammar engine, and the number of pages may not differ
from [`tools/pdf/page-counts.json`](tools/pdf/page-counts.json) by more than one page in a hundred. A difference that
is meant is recorded with `pnpm build:pdf --force --accept-pages`; commit the changed file with the change that
explains it.

A lesson that shows a piece of a word on its own (a letter, a beginning, an ending) marks it as
`:lhx[ø]{piece}`; it looks the same, and the check does not take it for a word.

When nothing it reads has changed, the build keeps the files it made last time. There is an edition of the PDFs for
every language that has the pages for it in `content/<code>/print/`: English and Dutch for now. The dictionary in
them goes from Dutch to Lhexian in both.

## Deployment

Every push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml): the checks, the dictionary files, the PDFs,
the static site, the browser tests against that site, and only then the publication. A failure anywhere stops the
run, so the site never goes out with PDFs of another version.

The site is hosted by Vercel, which builds nothing itself: [`vercel.json`](vercel.json) switches its builds on a push
off. The workflow packs the site it has just tested, unchanged, in the layout the host takes as a finished build
(`pnpm site:pack` writes `.vercel/output`) and uploads that.

The workflow needs these settings of the repository:

| Setting | Kind | What for |
|---|---|---|
| `SECRECY_PATTERNS` | secret | The list of the secrecy check; without it the run stops |
| `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | secrets | The publication; without them the site is built and tested, and the run then fails without publishing |
| `SITE_URL` | variable, optional | The address of the site, when it is not `https://lhexian.org` |

## Contributing

Every kind of contribution is welcome: a new word, an improvement, a proposal for the grammar or the spelling, lookup
words in your own language, a translation of the interface or a lesson, a recording, a bug report.

- **No git needed.** Fill in a form: [propose a word](../../issues/new?template=new-word.yml),
  [improve a word](../../issues/new?template=improvement.yml) or
  [report a bug on the site](../../issues/new?template=site-bug.yml). A maintainer does the rest.
- **With git.** A word is one line in a YAML file:

  ```yaml
  - {nl: aardappel, lhx: errepel, pos: noun}
  ```

  [`CONTRIBUTING.md`](CONTRIBUTING.md) says which file is for what, how to run the checks and what happens to a
  pull request.
- **Not sure yet.** Questions, practice sentences and half an idea belong in [Discussions](../../discussions).

[The guidelines](CONTRIBUTING.md#the-guidelines) are the only yardstick. A contribution that follows them and passes
the automatic checks is merged; taste is not a reason to turn a word down, and a refusal names the guideline it is
about. The site shows the same guidelines on its page about contributing: both come from
[`content/<language>/contribute/`](content/en/contribute/), and a test fails when they drift apart.

Everybody who takes part keeps to the [code of conduct](CODE_OF_CONDUCT.md).

### Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`, for example
`feat(language): add the word for lighthouse`. A git hook checks the message when you commit, and CI checks every
commit of a pull request. The allowed scopes are listed in [`commitlint.config.js`](commitlint.config.js).

### Where Lhexian comes from

Three ships ran aground on the same sandbank in one night: one from the far north, one from the warm south and one
from nearby. Under which flags they sailed is a secret, and the project keeps it that way. Please do not speculate
about it in issues, pull requests, code or documentation; an automatic check (`pnpm check:secrecy`) guards the
repository. Its list of patterns lives outside the repository, so locally the check has nothing to compare against
unless you provide your own list.

## Licences

Lhexian belongs to everyone.

| What | Licence |
|---|---|
| The language and all texts: `language/` (except `language/third-party/`) and `content/` | [CC0 1.0](LICENSE-LANGUAGE): public domain, no attribution needed |
| The code: everything else | [0BSD](LICENSE-CODE): do what you like, no attribution needed |
| Third-party material: `language/third-party/` | Its own licences, see [`language/third-party/README.md`](language/third-party/README.md) and [`SOURCES.md`](SOURCES.md) |

By opening a pull request you place your contribution under the licence of the files you change. The details are in
[`LICENSING.md`](LICENSING.md).

## Roadmap

| Phase | What | State |
|---|---|---|
| 0 | Skeleton: site framework, theme, interface languages, CI, secrecy check, licences | done |
| 1 | Lexicon pipeline, search, word pages | done |
| 2 | Grammar engine and tools: conjugator, noun builder, numbers, analyser, pronunciation | done |
| 3 | Lessons, exercises, flashcards, phrasebook, the story | done |
| 4 | PDF build, downloads, deployment | done |
| 5 | Contribution flow: the page about contributing, guidelines, forms and templates, "improve this word" | done |
| 6 | Sentence builder and rough translator, both without a server | done; the optional translator behind a server is an open decision and is not built |
| 7 | Full English, pages about licences, privacy and contact, accessibility, speed, launch | The site is online in six interface languages, Lhexian among them, with the lessons in Dutch, English, French, German and Spanish and the PDFs in Dutch and English; still open: a contact address |
