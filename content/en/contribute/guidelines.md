---
title: The guidelines
slug: guidelines
lang: en
description: The whole yardstick for a contribution to Lhexian. There is no second list.
---

## The guidelines

This is the whole yardstick. There is no second list. A contribution that follows the guidelines and passes the automatic check is merged. A refusal always names the guideline it is about.

### 1. A word follows the spelling

- Lhexian does not use the letters c, q and x.
- A w only comes after a k (:lhx[kwek]) and in a handful of words from nearby (:lhx[awel]).
- The :lhx[ø]{piece} only lives in :lhx[pjør]. Elsewhere you write eu: :lhx[pyeur].
- A y stands in a diphthong (:lhx[nay], :lhx[deyne]) and after l, n and p (:lhx[alyer], :lhx[banyo], :lhx[pyeur]). Everywhere else it is a j: :lhx[jo], :lhx[badjor].
- Before an r you write ei and not ey: :lhx[eirbizzem].
- A question or an exclamation gets one mark, in front and upside down, and ends with a plain full stop: :lhx[¿Kwomo stas.] :lhx[¡Hallo.]

The full explanation is in [Sound and spelling](/learn/sound-and-spelling). The automatic check knows these rules too, and it is less forgiving than the lesson.

### 2. It sounds like Lhexian

Three rules of thumb:

1. **You can read it aloud.** Whoever knows [Sound and spelling](/learn/sound-and-spelling) pronounces your word without you standing next to it: :lhx[badjor] is :pron[BA-djor] and :lhx[badjorlen] is :pron[ba-DJOR-len]. A word that needs instructions is not finished.
2. **It takes the endings.** A noun carries a plural and an article: :lhx[diros], :lhx[badjorlen]. A verb ends in :lhx[-en]{piece} when it is something you do (:lhx[traverken]) and in :lhx[-on]{piece} when it happens in the head or the heart (:lhx[penkon]).
3. **What you can build, you build.** When the parts exist, glue them together and do not make up a new root: :lhx[pjørbadjor] is :lhx[pjør] plus :lhx[badjor], :lhx[husake] is :lhx[husa] with :lhx[-ke]{piece} behind it and :lhx[diransa] is what you have with a :lhx[dir]. How that works is in [Word formation](/learn/word-formation).

### 3. It is not taken over

A word taken over whole from an existing language is not Lhexian. Give it a form of its own, or build it from parts that are already there.

### 4. It does not clash, and its meaning is clear

- First look up whether the Dutch headword already has a Lhexian word. If it does, you are proposing an improvement, not a new word.
- Look up your Lhexian word as well. If it already means something else, choose another form. The check warns you when you forget.
- Say what it means: a Dutch headword and a word class. If the Dutch word can go two ways, add a short note.

### 5. A proposal for the grammar or the spelling says what, why and how

A proposal says what changes and why, and gives example sentences: how it is now and how it will be. A large change starts as a proposal in :repo-link[Discussions]{page="discussions"}. Being wrong is cheaper there.

Whoever changes a rule also changes the expected results of the tests and the lesson that explains the rule. If you cannot change the code that applies the rules yourself, someone else may do that in a later pull request. Until then the proposal carries the label `waiting for engine`.

### 6. What is welcome and what is not

Every language has filthy words; so has Lhexian. Swear words, insults and vulgar words are ordinary contributions and get no special treatment.

Not welcome, in the dictionary or on the site:

- smut: sexually explicit material that goes beyond a word and its meaning, and anything that involves minors;
- gore;
- insults aimed at groups of people (origin, religion, orientation, disability) and curses that wish a disease on someone;
- words or example sentences that attack a real person.

### 7. The origin stays on the sandbank

Lhexian comes from the north, from the south and from nearby. Under which flags the three ships sailed is a secret; so says [the story](/story). So do not name a language as the source of a word, not even as a joke, and do not guess at it in an issue, a pull request, code or text. The automatic check keeps an eye on it.

### 8. What you contribute, you give away

Whoever contributes releases the contribution under the licence of the files it changes: CC0 for language and texts, 0BSD for code, and the existing licence for what is in `language/third-party/`. There is no separate agreement and nothing to sign. Only contribute what is yours to give away.

## What happens next

1. **The automatic check looks first.** It checks the spelling, the required fields, duplicate headwords and the alphabetical order, and it says in which line things go wrong.
2. **Then a maintainer reads your contribution**, next to the guidelines above and next to nothing else.
3. **What meets them is merged.** Taste is no reason to refuse. A maintainer may find your word ugly; it goes in anyway.
4. **With the next build** it is on the site, in the dictionary and in the PDFs.
