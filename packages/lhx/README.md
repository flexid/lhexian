# lhx

The grammar of Lhexian as plain functions: pure TypeScript, no framework, no file access. The site's tools run on
it in the browser, and the tests run it against the real language files.

```ts
import { parse } from 'yaml'
import { createGrammar, readRules } from './src/index.ts'

const grammar = createGrammar(readRules(parse(rulesYaml)))

grammar.conjugate('drikken')?.present.nos                    // drikkamos
grammar.buildNoun({ stem: 'dir', plural: true, article: 'neutral', postposition: 'kon' }).form // dirosenkon
grammar.numberToWords(21)                                    // tvostiez-eno
grammar.clock(3, 30)                                         // Trie i halvo.
grammar.pronounce('badjorlen').respelling                    // ba-DJOR-len
grammar.analyse('dirosenkon')[0]?.parts.map(part => part.text) // dir, os, en, kon
grammar.buildSentence({
  time: 'vandia',
  subject: { kind: 'pronoun', person: 'nos' },
  object: { kind: 'noun', stem: 'pjør', adjective: 'frikil' },
  verb: 'drikken',
  tense: 'present',
}).text                                                      // Vandia nos frikil pjør drikkamos.
```

## Where the rules live

`language/grammar/rules.yaml` is the single source of truth. `readRules` turns the parsed file into a typed
object and fails with the path of the field when something is missing or reads differently than expected.

- **Follows the file by itself:** endings, suffixes, articles, postpositions, pronouns, helper words, numbers,
  the irregular verb, the sounds of the letters, and the recipes of the tenses and moods ("stem + ade",
  "va ha + participle").
- **Written in code, checked by tests:** the l-rule, the three steps of the stress, how a word splits into
  syllables, the order of the noun chain, and the order of the sentence (question word, time, who, with whom,
  what, the denial, the verb). The tests hold these against the examples in the manual and against
  `tests/fixtures/grammar.json`.

## What it does not do

- It invents nothing. Numbers above 99 (apart from the words for a hundred, a thousand and a million) and clock
  times other than the full and the half hour are not settled in the language yet, so the functions return
  `undefined` there.
- It does not know the dictionary. `analyse` returns every reading the rules allow; the caller keeps the readings
  whose base word exists. `shared/lexicon/forms.ts` does that for the site.

## Known differences

The pronunciation follows the rules. A few hand-written respellings in the phrasebook and the slang file differ
from what the rules give; they are listed in `tests/fixtures/pronunciation-known-differences.json`, and a test
fails when that list changes. Words the analyser cannot read are listed in
`tests/fixtures/analyser-unread-words.json` in the same way.

## Tests

```sh
pnpm test
```
