<script setup lang="ts">
import { compareHeadwords, normalizeKey } from '#shared/lexicon/keys'

/** The core words of the language from A to Z, in three narrow columns: the word list at the back of the manual. */
const { locale } = useI18n()
const lexicon = useLexicon()
const { word: meaningOf } = useMeanings()

// The list runs from A to Z in the language of the reader, so each language gets a list of its own.
const { data: letters } = await useAsyncData(`core-word-list-${locale.value}`, async () => {
  const words = (await lexicon.featured())
    .filter(entry => entry.source === 'core')
    .map((entry) => {
      const { value, lang } = meaningOf(entry)
      return { key: `${entry.nl} ${entry.lhx}`, meaning: value.join(', '), lang, lhx: entry.lhx }
    })
    .sort((a, b) => compareHeadwords(a.meaning, b.meaning))
  const groups: { letter: string, words: typeof words }[] = []
  for (const word of words) {
    const letter = normalizeKey(word.meaning).slice(0, 1).toUpperCase()
    if (groups.at(-1)?.letter !== letter) groups.push({ letter, words: [] })
    groups.at(-1)!.words.push(word)
  }
  return groups
}, { default: () => [] })
</script>

<template>
  <div class="word-list">
    <template
      v-for="group in letters"
      :key="group.letter"
    >
      <p
        class="word-list-letter"
        data-heading
        aria-hidden="true"
      >
        {{ group.letter }}
      </p>
      <p
        v-for="word in group.words"
        :key="word.key"
        class="word-list-entry"
      >
        <span :lang="word.lang">{{ word.meaning }}</span>
        <LhxText>{{ word.lhx }}</LhxText>
      </p>
    </template>
  </div>
</template>

<style scoped>
.word-list {
  column-count: 3;
  column-gap: 7mm;
  column-rule: 0.5pt solid var(--ui-border);
  font-size: 8.5pt;
  line-height: 1.15;
}

@media (max-width: 40rem) {
  .word-list {
    column-count: 1;
  }
}

.word-list-letter {
  margin: 1.8mm 0 0.3mm;
  break-after: avoid;
  font-family: var(--font-serif);
  font-size: 11.5pt;
  font-weight: 900;
  line-height: 1;
  color: var(--color-gold-500);
}

.word-list-letter:first-child {
  margin-top: 0;
}

.word-list-entry {
  display: flex;
  margin: 0;
  justify-content: space-between;
  align-items: baseline;
  gap: 2mm;
  border-bottom: 0.4pt dotted var(--ui-border-accented);
  padding: 0.58mm 0;
  break-inside: avoid;
}

/* A word that is wider than its share of the column breaks; it never pushes the list past the sheet. */
.word-list-entry > * {
  min-width: 0;
  overflow-wrap: anywhere;
}

.word-list-entry [lang="lx"] {
  font-size: 9.2pt;
  text-align: right;
}
</style>
