<script setup lang="ts">
import type { DailyWord } from '#shared/lexicon/search'

/**
 * The word of the day. It depends on the date where the visitor is, so it is chosen in the browser and
 * never baked into the generated page. It comes from a small list of its own, so the page that shows it
 * does not load the dictionary.
 */
const { t } = useI18n()
const localePath = useLocalePath()
const lexicon = useLexicon()
const grammar = useGrammar()
const { phrase: meaning } = useMeanings()

const word = ref<DailyWord>()

onMounted(async () => {
  try {
    word.value = await lexicon.daily(new Date())
  }
  catch {
    // Without the word list there is no word of the day; the rest of the page does not depend on it.
  }
})
</script>

<template>
  <aside
    class="border-t-4 border-gold-500 bg-elevated px-5 py-4"
    aria-labelledby="word-of-the-day"
  >
    <h2
      id="word-of-the-day"
      class="label-caps font-sans text-toned"
    >
      {{ t('learn.wordOfTheDay') }}
    </h2>
    <p
      v-if="word"
      class="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1"
      data-testid="word-of-the-day"
    >
      <NuxtLink
        :to="localePath(wordPath(word.nl))"
        class="hover:underline"
      >
        <LhxText class="text-3xl">{{ word.lhx }}</LhxText>
      </NuxtLink>
      <span class="italic text-muted">{{ grammar.respell(word.lhx) }}</span>
      <span class="text-toned">
        <span :lang="meaning(word.nl, word.tr).lang">{{ meaning(word.nl, word.tr).value }}</span> · {{ t(`pos.${word.pos}`) }}
      </span>
    </p>
    <p
      v-else
      class="mt-2 text-3xl text-dimmed"
      aria-hidden="true"
    >
      …
    </p>
  </aside>
</template>
