<script setup lang="ts">
import type { AnalysisPart, NounPart } from '#lhx'

/**
 * A word shown as the chain it is glued from: every link in a box, with what it does underneath.
 * The l of the l-rule stands out, because it is the one link that means nothing.
 */
defineProps<{
  parts: (AnalysisPart | NounPart)[]
}>()

const { t } = useI18n()

function label(part: AnalysisPart | NounPart): string {
  if (part.role === 'article' && part.value) return t(`grammar.article.${part.value}`)
  if (part.role === 'person' && part.value) return t(`grammar.person.${part.value}`)
  return t(`grammar.role.${part.role}`)
}
</script>

<template>
  <ol
    class="flex flex-wrap items-start gap-x-1.5 gap-y-3"
    :aria-label="t('grammar.chain')"
  >
    <li
      v-for="(part, index) in parts"
      :key="index"
      class="flex items-start gap-1.5"
    >
      <span
        v-if="index > 0"
        class="pt-1.5 font-serif font-bold text-muted"
        aria-hidden="true"
      >+</span>
      <span class="flex flex-col items-center">
        <LhxText
          class="border px-2 py-1 text-lg font-semibold"
          :class="part.role === 'link' ? 'border-gold-500 bg-gold-500/15' : 'border-accented'"
        >{{ part.text }}</LhxText>
        <span class="mt-1 max-w-28 text-center text-xs text-muted">{{ label(part) }}</span>
      </span>
    </li>
  </ol>
</template>
