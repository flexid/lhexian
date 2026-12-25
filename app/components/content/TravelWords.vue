<script setup lang="ts">
/**
 * The words for on the way, theme by theme: the first words someone needs in a new place, each with what it
 * means in the language of the visitor. The selection is `language/phrases/travel.yaml`.
 */
const { t } = useI18n()
const localePath = useLocalePath()
const lexicon = useLexicon()
const { word: meaningOf } = useMeanings()

const { data: themes } = await useAsyncData('travel-words', () => lexicon.travel(), { default: () => [] })
</script>

<template>
  <div class="travel-words">
    <section
      v-for="theme in themes"
      :key="theme.theme"
      class="mt-8 first:mt-0"
      :data-theme="theme.theme"
    >
      <h3 class="label-caps border-b border-inverted pb-1 font-sans text-secondary">
        {{ t(`travel.theme.${theme.theme}`) }}
      </h3>
      <ul class="mt-2 grid gap-x-6 sm:grid-cols-2">
        <li
          v-for="word in theme.words"
          :key="word.nl"
          class="flex items-baseline justify-between gap-3 border-b border-default py-1.5"
        >
          <NuxtLink
            :to="localePath(wordPath(word.nl))"
            class="hover:underline"
          >
            <LhxText class="text-lg">{{ word.lhx }}</LhxText>
          </NuxtLink>
          <span
            class="text-right text-toned"
            :lang="meaningOf(word).lang"
          >{{ meaningOf(word).value.join(', ') }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>
