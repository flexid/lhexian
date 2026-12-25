# Contributing to Lhexian

Lhexian belongs to everyone, and version 2.0 is a beginning. A new word, an improvement, a proposal for the grammar
or the spelling, lookup words in your own language, a translation, a lesson, a recording, a bug report: all of it is
welcome, and none of it needs permission.

This is the technical version of the page about contributing on the site. The two share their guidelines word for
word: [The guidelines](#the-guidelines) below are the only yardstick, for you and for whoever reviews your
contribution.

## The short way: a form

You do not need git. Fill in a form and a maintainer puts your contribution in the right file. All you need is a
GitHub account.

- [Propose a word](../../issues/new?template=new-word.yml)
- [Improve a word](../../issues/new?template=improvement.yml)
- [Report a bug on the site](../../issues/new?template=site-bug.yml)

A question, a practice sentence or an idea that is not a proposal yet belongs in [Discussions](../../discussions).

## The pull request

### On GitHub

A word is one line in a file. Open the file (see [Which file for which purpose](#which-file-for-which-purpose)),
press the pencil, add or change your line and choose "Propose changes". GitHub makes the copy of the repository and
the pull request for you.

### On your own machine

You need [Node.js](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io) (run `corepack enable pnpm` once).

```bash
pnpm i               # install everything and set up the git hooks
pnpm lexicon:check   # check the language files
pnpm dev             # start the site at http://localhost:3000
```

| Command | When you need it |
|---|---|
| `pnpm lexicon:check` | After every change to `language/`: schema, spelling rules, duplicates, alphabetical order |
| `pnpm lexicon:fix` | Puts the word files back in alphabetical order, then checks |
| `pnpm lexicon:build` | Rebuilds the search files, so the site in `pnpm dev` knows your new word |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | After a change to code |
| `pnpm docs:sync` | After a change to the guidelines or the file map (see below) |

The other commands, and how the PDFs are built, are in the [README](README.md).

### Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): subject`. A git hook
checks the message when you commit, and every commit of a pull request is checked again.

```text
feat(language): add the word for lighthouse
fix(language): correct the word class of zeveren
docs(content): translate the lesson about nouns into English
```

The scopes are listed in [`commitlint.config.js`](commitlint.config.js). When you edit on GitHub, type the message
yourself: the one GitHub suggests does not pass.

### What happens to a pull request

Every pull request is checked automatically: code style, types, tests, the language files, the origin rule
(guideline 7) and a build of the whole site. A comment on the pull request lists the words it adds, changes or
removes, so everybody sees what the change does to the dictionary.

Then a maintainer reads it next to the guidelines. [What happens next](#what-happens-next) says the rest.

<!-- include: content/en/contribute/files.md -->
## Which file for which purpose

Everything that is language lives in `language/`. An entry is one line, so a new word is one added line. The page of a word says at the bottom which file it is in.

### A new word

`language/lexicon/core.yaml`: the Dutch headword, the Lhexian word and the word class. The file is in alphabetical order.

```yaml
- {nl: aardappel, lhx: errepel, pos: noun}
```

The word classes are `noun`, `verb`, `adj`, `adv`, `pronoun`, `numeral`, `postposition`, `conjunction`, `interjection` and `article`.

### An improvement to an existing word

If the word is in `core.yaml`, `regional.yaml` or `slang.yaml`, change its line there. If it is in none of the three, it comes from the large list in `language/lexicon/generated/`. Nobody edits that by hand. Put your improvement in `language/lexicon/overrides.yaml`; what is there wins.

```yaml
- {nl: vuurtoren, lhx: vuramatore, pos: noun, reason: "why the old form had to go"}
```

The example shows the word as it is now. Your line has the new form.

### A word from nearby

`language/lexicon/regional.yaml`: the Lhexian word, the Dutch headwords it translates, the group (`eten`, `mensen`, `dingen`, `doen`, `hoe` or `klein`) and the word class.

```yaml
- {lhx: eirbizzem, nl: [aardbei], group: eten, pos: noun}
```

### A swear word or an insult

`language/lexicon/slang.yaml`, under `words`. A whole curse goes under `expressions`, with its pronunciation and its strength from 1 (polite) to 4 (unforgivable).

```yaml
- {lhx: kutja, nl: [kut], pos: noun}
```

### A phrase for the phrasebook

`language/phrases/phrasebook.yaml`: the Dutch phrase, the Lhexian phrase and the pronunciation in Dutch spelling, with the stressed syllable in capitals.

```yaml
- {nl: Goedemorgen!, lhx: ¡Brueno kwek., pron_nl: broe-EE-no kwek}
```

### What the basics mean in your own language

`language/meanings/<code>.yaml`: what the hand-made words, the words for on the way (`language/phrases/travel.yaml`) and the phrasebook mean in one language, written and checked by hand. These are the first things anyone learns, so every language of the site must have all of them: a new core word, a new regional word or a new phrase needs a line in each of these files, and `pnpm lexicon:check` says what is missing. If you cannot write them all, say so in your pull request and someone else will. For a language that has no file yet, open an issue first.

```yaml
aardappel: [potato]
```

### A proposal for the grammar or the spelling

Three places at once: the rule in `language/grammar/rules.yaml`, the expected results in `tests/fixtures/grammar.json` and the lesson in `content/en/manual/` that explains the rule.

```yaml
plural: {after_consonant: os, after_vowel: s}
```

### Lookup words in your own language

`language/third-party/lookup/`, one file per first letter and one line per Dutch headword. The languages are listed under their code: `en`, `es`, `fr`, `it`, `pt` and `sv`. For a language that is not there yet, open an issue first.

```json
{"nl":"aai","tr":{"en":["wallop"],"es":["zurra"],"it":["bussa","percossa"]}}
```

The example is real. *Aai* is a caress, which shows at once why this work is needed.

### A translation of the interface

`i18n/locales/<code>.json`: one line per text. The brand line is translated too: every language says it in its own words.

```json
"dictionary": "Dictionary"
```

A new language is one line in `i18n/locales.ts`, one file `i18n/locales/<code>.json` and one folder `content/<code>/`.

### A translation of a lesson

Copy the file from `content/en/manual/` to `content/<code>/manual/`, leave `slug` as it is, set `lang` to your own code and translate the text. Lhexian stays between `:lhx[` and `]`. Until the translation exists, the site shows the lesson in another language and says so.

```md
Ever since, the Lhexian word for morning is :lhx[kwek].
```

### A lesson or an exercise

A lesson is a new file in `content/en/manual/`; English is the source language. The exercises are made from the word lists and from the example sentences in `language/phrases/examples.yaml`. A new sentence there is a new exercise.

```yaml
- {lhx: dirosen, nl: de vrienden}
```

### A recording of the pronunciation

The sound file goes below `public/audio/`, its name in the field `audio` of the word or the phrase. A recording is of a person; we do not take a synthetic voice.

```yaml
- {nl: Hallo!, lhx: ¡Hallo., pron_nl: HAL-lo, audio: phrases/hallo.mp3}
```

### A bug on the site

Report it with the form, or fix it yourself: the code of the site is in `app/`, the rules of the language in `packages/lhx/`.
<!-- /include -->

<!-- include: content/en/contribute/guidelines.md -->
## The guidelines

This is the whole yardstick. There is no second list. A contribution that follows the guidelines and passes the automatic check is merged. A refusal always names the guideline it is about.

### 1. A word follows the spelling

- Lhexian does not use the letters c, q and x.
- A w only comes after a k (`kwek`) and in a handful of words from nearby (`awel`).
- The `ø` only lives in `pjør`. Elsewhere you write eu: `pyeur`.
- A y stands in a diphthong (`nay`, `deyne`) and after l, n and p (`alyer`, `banyo`, `pyeur`). Everywhere else it is a j: `jo`, `badjor`.
- Before an r you write ei and not ey: `eirbizzem`.
- A question or an exclamation gets one mark, in front and upside down, and ends with a plain full stop: `¿Kwomo stas.` `¡Hallo.`

The full explanation is in [Sound and spelling](content/en/manual/03-sound-and-spelling.md). The automatic check knows these rules too, and it is less forgiving than the lesson.

### 2. It sounds like Lhexian

Three rules of thumb:

1. **You can read it aloud.** Whoever knows [Sound and spelling](content/en/manual/03-sound-and-spelling.md) pronounces your word without you standing next to it: `badjor` is *BA-djor* and `badjorlen` is *ba-DJOR-len*. A word that needs instructions is not finished.
2. **It takes the endings.** A noun carries a plural and an article: `diros`, `badjorlen`. A verb ends in `-en` when it is something you do (`traverken`) and in `-on` when it happens in the head or the heart (`penkon`).
3. **What you can build, you build.** When the parts exist, glue them together and do not make up a new root: `pjørbadjor` is `pjør` plus `badjor`, `husake` is `husa` with `-ke` behind it and `diransa` is what you have with a `dir`. How that works is in [Word formation](content/en/manual/13-word-formation.md).

### 3. It is not taken over

A word taken over whole from an existing language is not Lhexian. Give it a form of its own, or build it from parts that are already there.

### 4. It does not clash, and its meaning is clear

- First look up whether the Dutch headword already has a Lhexian word. If it does, you are proposing an improvement, not a new word.
- Look up your Lhexian word as well. If it already means something else, choose another form. The check warns you when you forget.
- Say what it means: a Dutch headword and a word class. If the Dutch word can go two ways, add a short note.

### 5. A proposal for the grammar or the spelling says what, why and how

A proposal says what changes and why, and gives example sentences: how it is now and how it will be. A large change starts as a proposal in [Discussions](../../discussions). Being wrong is cheaper there.

Whoever changes a rule also changes the expected results of the tests and the lesson that explains the rule. If you cannot change the code that applies the rules yourself, someone else may do that in a later pull request. Until then the proposal carries the label `waiting for engine`.

### 6. What is welcome and what is not

Every language has filthy words; so has Lhexian. Swear words, insults and vulgar words are ordinary contributions and get no special treatment.

Not welcome, in the dictionary or on the site:

- smut: sexually explicit material that goes beyond a word and its meaning, and anything that involves minors;
- gore;
- insults aimed at groups of people (origin, religion, orientation, disability) and curses that wish a disease on someone;
- words or example sentences that attack a real person.

### 7. The origin stays on the sandbank

Lhexian comes from the north, from the south and from nearby. Under which flags the three ships sailed is a secret; so says [the story](content/en/manual/01-welcome-to-lhexian.md). So do not name a language as the source of a word, not even as a joke, and do not guess at it in an issue, a pull request, code or text. The automatic check keeps an eye on it.

### 8. What you contribute, you give away

Whoever contributes releases the contribution under the licence of the files it changes: CC0 for language and texts, 0BSD for code, and the existing licence for what is in `language/third-party/`. There is no separate agreement and nothing to sign. Only contribute what is yours to give away.

## What happens next

1. **The automatic check looks first.** It checks the spelling, the required fields, duplicate headwords and the alphabetical order, and it says in which line things go wrong.
2. **Then a maintainer reads your contribution**, next to the guidelines above and next to nothing else.
3. **What meets them is merged.** Taste is no reason to refuse. A maintainer may find your word ugly; it goes in anyway.
4. **With the next build** it is on the site, in the dictionary and in the PDFs.
<!-- /include -->

## Changing the guidelines or the file map

The two sections above are not written here. Their source is
[`content/en/contribute/`](content/en/contribute/) (English, the source language) and its translations in
`content/<code>/contribute/`; the site shows the same files on its page about contributing.
Change them there, in every language, and run `pnpm docs:sync` to bring this document up to date. A test fails when
the two have drifted apart.

## Changing the language itself

A change to the grammar or the spelling touches three places, and the tests hold them together:

- the rule in [`language/grammar/rules.yaml`](language/grammar/rules.yaml);
- the expected results in [`tests/fixtures/grammar.json`](tests/fixtures/grammar.json);
- the lesson that explains the rule, in [`content/en/manual/`](content/en/manual/) and its translations.

The code that applies the rules is the grammar engine in [`packages/lhx/`](packages/lhx/). If you cannot change it
yourself, say so in the pull request: it gets the label `waiting for engine` and someone else may finish it in a
later pull request.

## Labels

| Label | Meaning |
|---|---|
| `new word` | A word the dictionary does not have yet |
| `improvement` | A change to a word, a phrase or a lookup word |
| `grammar` | A proposal for the grammar or the spelling |
| `translation` | A translation of the interface or of a lesson |
| `site` | A bug on the site, or a change to its code |
| `waiting for engine` | The rule is agreed; the grammar engine still has to follow |

## Code of conduct

Everybody who takes part keeps to the [code of conduct](CODE_OF_CONDUCT.md).

## Licence

By contributing you release your contribution under the licence of the files you change (guideline 8). Which
licence covers which files is in [`LICENSING.md`](LICENSING.md).
