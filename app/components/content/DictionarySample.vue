<script setup lang="ts">
import { entryTokens, nestCompounds } from '#shared/dictionary/layout'
import type { Token } from '#shared/dictionary/layout'

/**
 * One entry as the printed dictionary sets it, with a few of the compounds that stand under it.
 * It is made by the code that sets the dictionary itself, so the example cannot drift from the real thing.
 */
const props = withDefaults(defineProps<{
  /** The Dutch headword. */
  headword: string
  /** Headwords of the compounds to show under it. */
  with?: string[]
}>(), {
  with: () => [],
})

const lexicon = useLexicon()
const dutch = useDutchLang()

const { data: tokens } = await useAsyncData(`dictionary-sample-${props.headword}`, async (): Promise<Token[]> => {
  const entries = (await Promise.all([props.headword, ...props.with].map(word => lexicon.entry(word)))).filter(entry => entry !== undefined)
  const main = entries.find(entry => entry.nl === props.headword)
  if (!main) return []
  const { nested } = nestCompounds(entries)
  return entryTokens(main, nested)
}, { default: () => [] })
</script>

<template>
  <p class="dictionary-sample">
    <template
      v-for="(token, index) in tokens"
      :key="index"
    >
      <LhxText v-if="token.style === 'lhx'">
        {{ token.text }}
      </LhxText>
      <span
        v-else
        :class="`sample-${token.style}`"
        :lang="dutch"
      >{{ token.text }}</span>
      {{ ' ' }}
    </template>
    <span aria-hidden="true">…</span>
  </p>
</template>

<style scoped>
.sample-headword {
  font-weight: 700;
  color: var(--ui-text-highlighted);
}

.sample-pos {
  font-style: italic;
  color: var(--ui-text-muted);
}
</style>
