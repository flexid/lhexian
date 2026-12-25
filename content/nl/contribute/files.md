---
title: Welk bestand voor welk doel
slug: files
lang: nl
description: Waar elk soort bijdrage thuishoort, met telkens één voorbeeldregel.
---

## Welk bestand voor welk doel

Alles wat taal is, staat in `language/`. Een ingang is één regel, dus een nieuw woord is één toegevoegde regel. De pagina van een woord zegt onderaan in welk bestand het staat.

### Een nieuw woord

`language/lexicon/core.yaml`: het Nederlandse trefwoord, het Lhexiaanse woord en de woordsoort. Het bestand staat op alfabet.

```yaml
- {nl: aardappel, lhx: errepel, pos: noun}
```

De woordsoorten zijn `noun`, `verb`, `adj`, `adv`, `pronoun`, `numeral`, `postposition`, `conjunction`, `interjection` en `article`.

### Een verbetering van een bestaand woord

Staat het woord in `core.yaml`, `regional.yaml` of `slang.yaml`, verander dan daar de regel. Staat het in geen van de drie, dan komt het uit de grote lijst in `language/lexicon/generated/`. Die bewerkt niemand met de hand. Zet je verbetering in `language/lexicon/overrides.yaml`; wat daar staat, wint.

```yaml
- {nl: vuurtoren, lhx: vuramatore, pos: noun, reason: "waarom de oude vorm weg moest"}
```

Het voorbeeld toont het woord zoals het nu is. In jouw regel staat de nieuwe vorm.

### Een woord van dichtbij

`language/lexicon/regional.yaml`: het Lhexiaanse woord, de Nederlandse trefwoorden die het vertaalt, de groep (`eten`, `mensen`, `dingen`, `doen`, `hoe` of `klein`) en de woordsoort.

```yaml
- {lhx: eirbizzem, nl: [aardbei], group: eten, pos: noun}
```

### Een vloek of een scheldwoord

`language/lexicon/slang.yaml`, onder `words`. Een hele verwensing komt onder `expressions`, met haar uitspraak en haar sterkte van 1 (beleefd) tot 4 (onvergeeflijk).

```yaml
- {lhx: kutja, nl: [kut], pos: noun}
```

### Een zin voor de taalgids

`language/phrases/phrasebook.yaml`: de Nederlandse zin, de Lhexiaanse zin en de uitspraak in Nederlandse letters, met de beklemtoonde lettergreep in hoofdletters.

```yaml
- {nl: Goedemorgen!, lhx: ¡Brueno kwek., pron_nl: broe-EE-no kwek}
```

### Wat de basis betekent in je eigen taal

`language/meanings/<code>.yaml`: wat de handgemaakte woorden, de woorden voor onderweg (`language/phrases/travel.yaml`) en de taalgids betekenen in één taal, met de hand geschreven en nagekeken. Dit is wat iedereen als eerste leert, dus elke taal van de site moet ze allemaal hebben: een nieuw kernwoord, een nieuw streekwoord of een nieuwe zin krijgt een regel in elk van die bestanden, en `pnpm lexicon:check` zegt wat er ontbreekt. Lukt het je niet voor alle talen, zeg dat dan in je pull request; iemand anders vult ze aan. Open voor een taal die nog geen bestand heeft eerst een issue.

```yaml
aardappel: [potato]
```

### Een voorstel voor de grammatica of de spelling

Drie plaatsen tegelijk: de regel in `language/grammar/rules.yaml`, de verwachte uitkomsten in `tests/fixtures/grammar.json` en de les in `content/en/manual/` waarin de regel staat.

```yaml
plural: {after_consonant: os, after_vowel: s}
```

### Opzoekwoorden in je eigen taal

`language/third-party/lookup/`, één bestand per beginletter en één regel per Nederlands trefwoord. De talen staan onder hun code: `en`, `es`, `fr`, `it`, `pt` en `sv`. Voor een taal die er nog niet bij staat, open je eerst een issue.

```json
{"nl":"aai","tr":{"en":["wallop"],"es":["zurra"],"it":["bussa","percossa"]}}
```

Het voorbeeld is echt. Je ziet meteen waarom dit werk nodig is.

### Een vertaling van de interface

`i18n/locales/<code>.json`: één regel per tekst. Ook de merkregel wordt vertaald: elke taal zegt hem in haar eigen woorden.

```json
"dictionary": "Woordenboek"
```

Een nieuwe taal is één regel in `i18n/locales.ts`, één bestand `i18n/locales/<code>.json` en één map `content/<code>/`.

### Een vertaling van een les

Kopieer het bestand uit `content/en/manual/` naar `content/<code>/manual/`, laat `slug` staan, zet `lang` op je eigen code en vertaal de tekst. Lhexiaans blijft tussen `:lhx[` en `]` staan. Tot de vertaling er is, toont de site de les in een andere taal en zegt ze dat erbij.

```md
Ever since, the Lhexian word for morning is :lhx[kwek].
```

### Een les of een oefening

Een les is een nieuw bestand in `content/en/manual/`; het Engels is de brontaal. De oefeningen worden gemaakt uit de woordenlijsten en uit de voorbeeldzinnen in `language/phrases/examples.yaml`. Een nieuwe zin daar is dus een nieuwe oefening.

```yaml
- {lhx: dirosen, nl: de vrienden}
```

### Een opname van de uitspraak

Het geluidsbestand komt onder `public/audio/`, zijn naam in het veld `audio` van het woord of de zin. Een opname is van een mens; een nagemaakte stem nemen we niet op.

```yaml
- {nl: Hallo!, lhx: ¡Hallo., pron_nl: HAL-lo, audio: phrases/hallo.mp3}
```

### Een fout op de site

Meld ze met het formulier, of herstel ze zelf: de code van de site staat in `app/`, de regels van de taal in `packages/lhx/`.
