---
title: Which file for which purpose
slug: files
lang: en
description: Where each kind of contribution belongs, with one example line each.
---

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
