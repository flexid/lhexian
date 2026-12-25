<script setup lang="ts">
import type { Reading } from '#shared/lexicon/forms'

/** Tells the visitor that the word they typed is an inflected form, and leads to the base word. */
defineProps<{
  /** The word as typed. */
  form: string
  reading: Reading
}>()

const { t } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <div class="border-l-4 border-primary bg-elevated px-4 py-3">
    <i18n-t
      keypath="search.formOf"
      tag="p"
      class="text-sm text-toned"
    >
      <template #form>
        <LhxText class="font-semibold text-highlighted">
          {{ form }}
        </LhxText>
      </template>
    </i18n-t>
    <ul class="mt-1">
      <li
        v-for="headword in reading.headwords"
        :key="headword.nl"
      >
        <NuxtLink
          :to="localePath(wordPath(headword.nl))"
          class="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-1 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <LhxText class="text-xl">{{ reading.lemma }}</LhxText>
          <span lang="nl">{{ headword.nl }}</span>
          <span class="text-sm text-muted">{{ t(`pos.${headword.pos}`) }}</span>
        </NuxtLink>
      </li>
    </ul>
    <WordChain
      v-if="reading.analysis"
      class="mt-2"
      :parts="reading.analysis.parts"
    />
  </div>
</template>
