---
title: Quel fichier pour quel usage
slug: files
lang: fr
description: Où va chaque sorte de contribution, avec chaque fois une ligne d’exemple.
---

## Quel fichier pour quel usage

Tout ce qui est langue vit dans `language/`. Une entrée, c’est une ligne ; un mot nouveau, c’est donc une ligne ajoutée. La page d’un mot dit en bas dans quel fichier il se trouve.

### Un mot nouveau

`language/lexicon/core.yaml` : l’entrée néerlandaise, le mot lhexian et la classe de mot. Le fichier est dans l’ordre alphabétique.

```yaml
- {nl: aardappel, lhx: errepel, pos: noun}
```

Les classes de mots sont `noun`, `verb`, `adj`, `adv`, `pronoun`, `numeral`, `postposition`, `conjunction`, `interjection` et `article`.

### Une amélioration d’un mot existant

Si le mot est dans `core.yaml`, `regional.yaml` ou `slang.yaml`, modifie sa ligne là. S’il n’est dans aucun des trois, il vient de la grande liste de `language/lexicon/generated/`. Personne ne la modifie à la main. Mets ton amélioration dans `language/lexicon/overrides.yaml` ; ce qui s’y trouve l’emporte.

```yaml
- {nl: vuurtoren, lhx: vuramatore, pos: noun, reason: "why the old form had to go"}
```

L’exemple montre le mot tel qu’il est aujourd’hui. Ta ligne porte la nouvelle forme.

### Un mot du coin

`language/lexicon/regional.yaml` : le mot lhexian, les entrées néerlandaises qu’il traduit, le groupe (`eten`, `mensen`, `dingen`, `doen`, `hoe` ou `klein`) et la classe de mot.

```yaml
- {lhx: eirbizzem, nl: [aardbei], group: eten, pos: noun}
```

### Un juron ou une insulte

`language/lexicon/slang.yaml`, sous `words`. Une malédiction entière va sous `expressions`, avec sa prononciation et sa force, de 1 (poli) à 4 (impardonnable).

```yaml
- {lhx: kutja, nl: [kut], pos: noun}
```

### Une phrase pour le guide de conversation

`language/phrases/phrasebook.yaml` : la phrase en néerlandais, la phrase en lhexian et la prononciation en orthographe néerlandaise, avec la syllabe accentuée en capitales.

```yaml
- {nl: Goedemorgen!, lhx: ¡Brueno kwek., pron_nl: broe-EE-no kwek}
```

### Ce que les bases veulent dire dans ta propre langue

`language/meanings/<code>.yaml` : ce que les mots faits à la main, les mots du voyage (`language/phrases/travel.yaml`) et le guide de conversation veulent dire dans une langue, écrit et vérifié à la main. Ce sont les premières choses que l’on apprend ; chaque langue du site doit donc les avoir toutes : un nouveau mot fondamental, un nouveau mot du coin ou une nouvelle phrase a besoin d’une ligne dans chacun de ces fichiers, et `pnpm lexicon:check` dit ce qui manque. Si tu ne peux pas les écrire toutes, dis-le dans ta pull request et quelqu’un d’autre le fera. Pour une langue qui n’a pas encore de fichier, ouvre d’abord une issue.

```yaml
aardappel: [potato]
```

### Une proposition pour la grammaire ou l’orthographe

Trois endroits à la fois : la règle dans `language/grammar/rules.yaml`, les résultats attendus dans `tests/fixtures/grammar.json` et la leçon de `content/en/manual/` qui explique la règle.

```yaml
plural: {after_consonant: os, after_vowel: s}
```

### Des mots de recherche dans ta propre langue

`language/third-party/lookup/`, un fichier par première lettre et une ligne par entrée néerlandaise. Les langues y figurent sous leur code : `en`, `es`, `fr`, `it`, `pt` et `sv`. Pour une langue qui n’y est pas encore, ouvre d’abord une issue.

```json
{"nl":"aai","tr":{"en":["wallop"],"es":["zurra"],"it":["bussa","percossa"]}}
```

L’exemple est réel. *Aai* est une caresse, ce qui montre d’emblée pourquoi ce travail est nécessaire.

### Une traduction de l’interface

`i18n/locales/<code>.json` : une ligne par texte. La devise est traduite aussi : chaque langue la dit avec ses propres mots.

```json
"dictionary": "Dictionnaire"
```

Une nouvelle langue, c’est une ligne dans `i18n/locales.ts`, un fichier `i18n/locales/<code>.json` et un dossier `content/<code>/`.

### Une traduction d’une leçon

Copie le fichier de `content/en/manual/` vers `content/<code>/manual/`, laisse `slug` tel quel, mets ton propre code dans `lang` et traduis le texte. Le lhexian reste entre `:lhx[` et `]`. Tant que la traduction n’existe pas, le site affiche la leçon dans une autre langue et le dit.

```md
Ever since, the Lhexian word for morning is :lhx[kwek].
```

### Une leçon ou un exercice

Une leçon est un nouveau fichier dans `content/en/manual/` ; l’anglais est la langue source. Les exercices sont fabriqués à partir des listes de mots et des phrases d’exemple de `language/phrases/examples.yaml`. Une nouvelle phrase là-bas, c’est un nouvel exercice.

```yaml
- {lhx: dirosen, nl: de vrienden}
```

### Un enregistrement de la prononciation

Le fichier son va sous `public/audio/`, son nom dans le champ `audio` du mot ou de la phrase. Un enregistrement est celui d’une personne ; nous ne prenons pas de voix de synthèse.

```yaml
- {nl: Hallo!, lhx: ¡Hallo., pron_nl: HAL-lo, audio: phrases/hallo.mp3}
```

### Un bug sur le site

Signale-le avec le formulaire, ou corrige-le toi-même : le code du site est dans `app/`, les règles de la langue dans `packages/lhx/`.
