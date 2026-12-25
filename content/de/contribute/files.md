---
title: Welche Datei wofür
slug: files
lang: de
description: Wohin jede Art von Beitrag gehört, mit je einer Beispielzeile.
---

## Welche Datei wofür

Alles, was Sprache ist, liegt in `language/`. Ein Eintrag ist eine Zeile, ein neues Wort ist also eine zusätzliche Zeile. Die Seite eines Wortes sagt unten, in welcher Datei es steht.

### Ein neues Wort

`language/lexicon/core.yaml`: das niederländische Stichwort, das lhexianische Wort und die Wortart. Die Datei ist alphabetisch geordnet.

```yaml
- {nl: aardappel, lhx: errepel, pos: noun}
```

Die Wortarten sind `noun`, `verb`, `adj`, `adv`, `pronoun`, `numeral`, `postposition`, `conjunction`, `interjection` und `article`.

### Eine Verbesserung an einem bestehenden Wort

Steht das Wort in `core.yaml`, `regional.yaml` oder `slang.yaml`, änderst du dort seine Zeile. Steht es in keiner der drei, kommt es aus der großen Liste in `language/lexicon/generated/`. Die bearbeitet niemand von Hand. Schreib deine Verbesserung in `language/lexicon/overrides.yaml`; was dort steht, gewinnt.

```yaml
- {nl: vuurtoren, lhx: vuramatore, pos: noun, reason: "warum die alte Form weg musste"}
```

Das Beispiel zeigt das Wort, wie es jetzt ist. In deiner Zeile steht die neue Form.

### Ein Wort aus der Nähe

`language/lexicon/regional.yaml`: das lhexianische Wort, die niederländischen Stichwörter, die es übersetzt, die Gruppe (`eten`, `mensen`, `dingen`, `doen`, `hoe` oder `klein`) und die Wortart.

```yaml
- {lhx: eirbizzem, nl: [aardbei], group: eten, pos: noun}
```

### Ein Fluchwort oder eine Beleidigung

`language/lexicon/slang.yaml`, unter `words`. Ein ganzer Fluch kommt unter `expressions`, mit seiner Aussprache und seiner Stärke von 1 (höflich) bis 4 (unverzeihlich).

```yaml
- {lhx: kutja, nl: [kut], pos: noun}
```

### Ein Satz für den Sprachführer

`language/phrases/phrasebook.yaml`: der niederländische Satz, der lhexianische Satz und die Aussprache in niederländischer Schreibweise, mit der betonten Silbe in Großbuchstaben.

```yaml
- {nl: Goedemorgen!, lhx: ¡Brueno kwek., pron_nl: broe-EE-no kwek}
```

### Was die Grundlagen in deiner eigenen Sprache bedeuten

`language/meanings/<code>.yaml`: was die von Hand gemachten Wörter, die Wörter für unterwegs (`language/phrases/travel.yaml`) und der Sprachführer in einer Sprache bedeuten, von Hand geschrieben und geprüft. Das sind die ersten Dinge, die jemand lernt, deshalb muss jede Sprache der Website sie alle haben: Ein neues Kernwort, ein neues Wort aus der Nähe oder ein neuer Satz braucht eine Zeile in jeder dieser Dateien, und `pnpm lexicon:check` sagt, was fehlt. Wenn du nicht alle schreiben kannst, sag das in deinem Pull Request, und jemand anderes tut es. Für eine Sprache, die noch keine Datei hat, öffnest du zuerst ein Issue.

```yaml
aardappel: [Kartoffel]
```

### Ein Vorschlag für die Grammatik oder die Rechtschreibung

Drei Stellen auf einmal: die Regel in `language/grammar/rules.yaml`, die erwarteten Ergebnisse in `tests/fixtures/grammar.json` und die Lektion in `content/en/manual/`, die die Regel erklärt.

```yaml
plural: {after_consonant: os, after_vowel: s}
```

### Suchwörter in deiner eigenen Sprache

`language/third-party/lookup/`, eine Datei pro Anfangsbuchstabe und eine Zeile pro niederländischem Stichwort. Die Sprachen stehen unter ihrem Code: `en`, `es`, `fr`, `it`, `pt` und `sv`. Für eine Sprache, die noch nicht dabei ist, öffnest du zuerst ein Issue.

```json
{"nl":"aai","tr":{"en":["wallop"],"es":["zurra"],"it":["bussa","percossa"]}}
```

Das Beispiel ist echt. *Aai* heißt Streicheln, und damit ist sofort klar, warum diese Arbeit nötig ist.

### Eine Übersetzung der Oberfläche

`i18n/locales/<code>.json`: eine Zeile pro Text. Auch der Leitspruch wird übersetzt: Jede Sprache sagt ihn in ihren eigenen Worten.

```json
"dictionary": "Wörterbuch"
```

Eine neue Sprache ist eine Zeile in `i18n/locales.ts`, eine Datei `i18n/locales/<code>.json` und ein Ordner `content/<code>/`.

### Eine Übersetzung einer Lektion

Kopier die Datei aus `content/en/manual/` nach `content/<code>/manual/`, lass `slug`, wie es ist, setz `lang` auf deinen eigenen Code und übersetz den Text. Lhexian bleibt zwischen `:lhx[` und `]`. Bis es die Übersetzung gibt, zeigt die Website die Lektion in einer anderen Sprache und sagt das auch.

```md
Ever since, the Lhexian word for morning is :lhx[kwek].
```

### Eine Lektion oder eine Übung

Eine Lektion ist eine neue Datei in `content/en/manual/`; Englisch ist die Ausgangssprache. Die Übungen werden aus den Wortlisten und aus den Beispielsätzen in `language/phrases/examples.yaml` gemacht. Ein neuer Satz dort ist eine neue Übung.

```yaml
- {lhx: dirosen, nl: de vrienden}
```

### Eine Aufnahme der Aussprache

Die Tondatei kommt unter `public/audio/`, ihr Name in das Feld `audio` des Wortes oder des Satzes. Eine Aufnahme stammt von einem Menschen; eine synthetische Stimme nehmen wir nicht.

```yaml
- {nl: Hallo!, lhx: ¡Hallo., pron_nl: HAL-lo, audio: phrases/hallo.mp3}
```

### Ein Fehler auf der Website

Melde ihn mit dem Formular oder behebe ihn selbst: Der Code der Website liegt in `app/`, die Regeln der Sprache in `packages/lhx/`.
