<script setup lang="ts">
import regional from '#build/language/regional.mjs'
import { REGIONAL_GROUPS } from '#shared/lexicon/types'

/** The words from nearby, group by group. Read from the language data. */
const { t } = useI18n()
const { pick } = useMeanings()
const localePath = useLocalePath()

const groups = REGIONAL_GROUPS.map(group => ({
  group,
  words: regional.filter(word => word.group === group),
})).filter(group => group.words.length > 0)
</script>

<template>
  <div class="my-6">
    <section
      v-for="group in groups"
      :key="group.group"
      class="mt-8 first:mt-0 print:mt-4"
    >
      <h3 class="label-caps border-b border-inverted pb-1 font-sans text-secondary">
        {{ t(`regionalGroup.${group.group}`) }}
      </h3>
      <ul class="mt-2 grid gap-x-6 sm:grid-cols-2 print:mt-0">
        <li
          v-for="word in group.words"
          :key="word.lhx"
          class="flex items-baseline justify-between gap-3 border-b border-default py-1.5 print:py-0.5"
        >
          <NuxtLink
            :to="localePath(wordPath(word.nl[0]!))"
            class="hover:underline"
          >
            <LhxText class="text-lg print:text-base">{{ word.lhx }}</LhxText>
          </NuxtLink>
          <span
            class="text-right text-toned"
            :lang="pick(word.nl, word.tr).lang"
          >{{ pick(word.nl, word.tr).value.join(', ') }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
