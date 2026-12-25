<script setup lang="ts">
import type { SearchHit } from '#shared/lexicon/search'

/** One search result: the Lhexian word, what it means, and how the query matched. */
const props = defineProps<{
  hit: SearchHit
}>()

const { t } = useI18n()
const localePath = useLocalePath()
const { languageName } = useLanguageNames()

/** A lookup word in another language than Dutch led to this hit. */
const viaLookupWord = computed(() => props.hit.via !== 'nl' && props.hit.via !== 'lhx')
</script>

<template>
  <NuxtLink
    :to="localePath(wordPath(hit.nl))"
    class="group flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-default px-1 py-3 hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-2 focus-visible:outline-primary"
  >
    <LhxText class="text-xl">{{ hit.lhx }}</LhxText>
    <span class="text-default">
      <template v-if="viaLookupWord">
        <span :lang="hit.via">{{ hit.matched }}</span>
        <span class="text-muted"> · </span>
      </template>
      <span lang="nl">{{ hit.nl }}</span>
    </span>
    <span
      v-if="hit.pos"
      class="text-sm text-muted"
    >{{ t(`pos.${hit.pos}`) }}</span>
    <span
      v-if="viaLookupWord"
      class="text-sm text-muted"
    >{{ t('search.matchedAutomatically', { language: languageName(hit.via) }) }}</span>
    <UBadge
      v-if="hit.match === 'approximate'"
      color="neutral"
      variant="subtle"
      :label="t('search.approximate')"
    />
  </NuxtLink>
</template>
