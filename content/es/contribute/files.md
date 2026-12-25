---
title: Qué archivo para qué
slug: files
lang: es
description: Dónde va cada tipo de aportación, con una línea de ejemplo para cada una.
---

## Qué archivo para qué

Todo lo que es lengua vive en `language/`. Una entrada es una línea, así que una palabra nueva es una línea añadida. La página de una palabra dice abajo en qué archivo está.

### Una palabra nueva

`language/lexicon/core.yaml`: la entrada neerlandesa, la palabra en lhexian y la clase de palabra. El archivo está en orden alfabético.

```yaml
- {nl: aardappel, lhx: errepel, pos: noun}
```

Las clases de palabra son `noun`, `verb`, `adj`, `adv`, `pronoun`, `numeral`, `postposition`, `conjunction`, `interjection` y `article`.

### Una mejora de una palabra que ya existe

Si la palabra está en `core.yaml`, `regional.yaml` o `slang.yaml`, cambia allí su línea. Si no está en ninguno de los tres, viene de la lista grande de `language/lexicon/generated/`. Esa nadie la edita a mano. Pon tu mejora en `language/lexicon/overrides.yaml`; lo que está allí gana.

```yaml
- {nl: vuurtoren, lhx: vuramatore, pos: noun, reason: "por qué la forma antigua tenía que irse"}
```

El ejemplo muestra la palabra tal como es ahora. En tu línea va la forma nueva.

### Una palabra de cerca

`language/lexicon/regional.yaml`: la palabra en lhexian, las entradas neerlandesas que traduce, el grupo (`eten`, `mensen`, `dingen`, `doen`, `hoe` o `klein`) y la clase de palabra.

```yaml
- {lhx: eirbizzem, nl: [aardbei], group: eten, pos: noun}
```

### Una palabrota o un insulto

`language/lexicon/slang.yaml`, bajo `words`. Una maldición entera va bajo `expressions`, con su pronunciación y su fuerza, de 1 (educada) a 4 (imperdonable).

```yaml
- {lhx: kutja, nl: [kut], pos: noun}
```

### Una frase para la guía de conversación

`language/phrases/phrasebook.yaml`: la frase en neerlandés, la frase en lhexian y la pronunciación en ortografía neerlandesa, con la sílaba acentuada en mayúsculas.

```yaml
- {nl: Goedemorgen!, lhx: ¡Brueno kwek., pron_nl: broe-EE-no kwek}
```

### Lo que significa lo básico en tu propia lengua

`language/meanings/<code>.yaml`: lo que las palabras hechas a mano, las palabras para el camino (`language/phrases/travel.yaml`) y la guía de conversación significan en una lengua, escrito y comprobado a mano. Son lo primero que aprende cualquiera, así que cada lengua del sitio tiene que tenerlo todo: una palabra básica nueva, una palabra de cerca nueva o una frase nueva necesita una línea en cada uno de estos archivos, y `pnpm lexicon:check` dice qué falta. Si no puedes escribirlas todas, dilo en tu pull request y lo hará otra persona. Para una lengua que todavía no tiene archivo, abre primero una issue.

```yaml
aardappel: [potato]
```

### Una propuesta para la gramática o la ortografía

Tres sitios a la vez: la regla en `language/grammar/rules.yaml`, los resultados esperados en `tests/fixtures/grammar.json` y la lección de `content/en/manual/` que explica la regla.

```yaml
plural: {after_consonant: os, after_vowel: s}
```

### Palabras de búsqueda en tu propia lengua

`language/third-party/lookup/`, un archivo por letra inicial y una línea por entrada neerlandesa. Las lenguas figuran bajo su código: `en`, `es`, `fr`, `it`, `pt` y `sv`. Para una lengua que todavía no está, abre primero una issue.

```json
{"nl":"aai","tr":{"en":["wallop"],"es":["zurra"],"it":["bussa","percossa"]}}
```

El ejemplo es real. *Aai* es una caricia, lo que deja claro de inmediato por qué hace falta este trabajo.

### Una traducción de la interfaz

`i18n/locales/<code>.json`: una línea por texto. El lema también se traduce: cada lengua lo dice con sus propias palabras.

```json
"dictionary": "Diccionario"
```

Una lengua nueva es una línea en `i18n/locales.ts`, un archivo `i18n/locales/<code>.json` y una carpeta `content/<code>/`.

### Una traducción de una lección

Copia el archivo de `content/en/manual/` a `content/<code>/manual/`, deja `slug` como está, pon en `lang` tu propio código y traduce el texto. El lhexian se queda entre `:lhx[` y `]`. Mientras la traducción no exista, el sitio muestra la lección en otra lengua y lo dice.

```md
Ever since, the Lhexian word for morning is :lhx[kwek].
```

### Una lección o un ejercicio

Una lección es un archivo nuevo en `content/en/manual/`; el inglés es la lengua de origen. Los ejercicios se hacen a partir de las listas de palabras y de las frases de ejemplo de `language/phrases/examples.yaml`. Una frase nueva allí es un ejercicio nuevo.

```yaml
- {lhx: dirosen, nl: de vrienden}
```

### Una grabación de la pronunciación

El archivo de sonido va dentro de `public/audio/`, y su nombre en el campo `audio` de la palabra o de la frase. Una grabación es de una persona; no aceptamos voces sintéticas.

```yaml
- {nl: Hallo!, lhx: ¡Hallo., pron_nl: HAL-lo, audio: phrases/hallo.mp3}
```

### Un error en el sitio

Informa de él con el formulario, o arréglalo tú: el código del sitio está en `app/`, las reglas de la lengua en `packages/lhx/`.
