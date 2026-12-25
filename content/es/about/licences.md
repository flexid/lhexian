---
title: De todos
slug: licences
lang: es
description: Qué es de quién. La respuesta corta es que de nadie; la larga está abajo, con las fuentes.
---

El lhexian no tiene dueño. Puedes hablarlo, escribirlo, imprimirlo, venderlo, reconstruirlo y ponerlo en una taza sin pedir permiso a nadie y sin nombrar a nadie. Tampoco hay marca registrada: quien usa el nombre, usa el nombre.

Esto es un resumen para profanos y no asesoramiento jurídico. Los textos completos están en el repositorio, y son los que mandan.

## Qué está bajo qué licencia

| Qué | Licencia | Qué significa |
|---|---|---|
| La lengua: palabras, gramática, frases | CC0 1.0 | De todos. Sin permiso, sin atribución. |
| Las lecciones, la historia, el manual en PDF | CC0 1.0 | Lo mismo. |
| El código de este sitio | 0BSD | De uso libre, sin condiciones. |
| Material de otros | como se indica abajo | Conserva su propia licencia. |

Los textos oficiales: :repo-link[CC0 1.0]{path="LICENSE-LANGUAGE"} para la lengua y los textos, :repo-link[0BSD]{path="LICENSE-CODE"} para el código. El reparto por carpetas está en :repo-link[LICENSING.md]{path="LICENSING.md"}.

## Lo que viene de otros

El diccionario se construyó con datos léxicos abiertos. Ese material no es lhexian y sigue bajo su propia licencia. En el repositorio vive aparte, en `language/third-party/`.

| Se usa para | Fuente | Licencia |
|---|---|---|
| Las entradas neerlandesas | lista de palabras de OpenTaal | BSD 2-Clause o CC BY 3.0 |
| Las clases de palabra y la definición breve de una palabra | Open Dutch WordNet | CC BY-SA 4.0 |
| Palabras de búsqueda en inglés, clases de verbos | Princeton WordNet 3.0 | WordNet License |
| Palabras de búsqueda en las demás lenguas | Open Multilingual Wordnet 1.4 | según el wordnet, véase abajo |
| Palabras de búsqueda adicionales | datos de Wiktionary, distribuidos con Open Multilingual Wordnet | CC BY-SA |
| Frecuencias de palabras, para elegir los compuestos | wikipedia-word-frequency (I. Semenov), FrequencyWords (H. Dave) | véase el repositorio de la fuente |

Qué wordnet aporta las palabras de búsqueda de qué lengua, y bajo qué licencia, está en :repo-link[SOURCES.md]{path="SOURCES.md"}.

## Qué llevarte cuando pasas el diccionario a otros

Para las palabras del lhexian: nada. Para lo que está a su lado:

- **La definición breve** de una palabra procede de Open Dutch WordNet y está bajo CC BY-SA 4.0. Quien copia esa definición nombra la fuente y la pasa bajo la misma licencia. El diccionario en PDF contiene esas definiciones, y lo dice en cada página.
- **La lista de entradas neerlandesas** se sacó de la lista de palabras de OpenTaal. Conserva esa mención.
- **Las palabras de búsqueda** se emparejaron automáticamente y conservan la licencia de su wordnet. Contienen errores; las correcciones son bienvenidas.

## Lo que aportas

Quien envía una palabra, una lección o una corrección pone esa aportación bajo la licencia del archivo al que va a parar. Para todo lo que es lhexian, esa licencia es CC0: lo regalas, a todos, para siempre. Lee primero [las pautas](/contribute#guidelines).
