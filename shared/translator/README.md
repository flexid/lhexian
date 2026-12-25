# The rough translator

Dutch → Lhexian and back, in the browser, without a server. It is rough on purpose: it knows the words and the
rules, not what a sentence means, and the site always shows its result with the label "rough translation".

## What it does

`createTranslator(lexicon, grammar, phrases).translate(text, options)` in [`translate.ts`](translate.ts):

1. A sentence that is in the phrasebook as a whole is taken from it as it stands.
2. Every other word is looked up as typed and as the base of an inflected form: a plural, a quality with -e, a
   comparative, a form of a verb. [`dutch.ts`](dutch.ts) proposes the bases; the dictionary decides which exist.
3. The sentence is split into clauses. In every clause the verb goes last, with the helper of its tense directly
   before it; articles and prepositions are glued behind their noun; the link verb falls away in the present.
4. Every Lhexian form is built by the grammar engine in [`packages/lhx`](../../packages/lhx/). No Lhexian word or
   ending is written in this folder: the small words come from `language/grammar/rules.yaml`, the rest from the
   dictionary.

The result lists, per piece, the Dutch words it stands for, the other readings of a word, the Dutch words that
were left out, and the words that were not found. Those stay in the sentence between square brackets.

`glossText(lexicon, grammar, text)` in [`gloss.ts`](gloss.ts) goes the other way: it reads every Lhexian word with
the analyser and gives its Dutch meanings, word for word, without making a Dutch sentence of them.

## What it does not do

- It does not understand. Expressions are taken literally, separable verbs are pulled apart, and of a word with
  two meanings it takes one.
- It reads Dutch only: the dictionary is kept in Dutch, and the other languages only have lookup words.
- It adds nothing to the language. A word that is not in the dictionary is reported, never made up.

## Tests

The Dutch sentences of the manual, with the Lhexian the manual gives for them, are the test set in
[`tests/unit/translator/`](../../tests/unit/translator/). A sentence of the manual that the translator cannot
reproduce is not in the set; add it there when a change makes it work.
