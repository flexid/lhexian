<script setup lang="ts">
import type { Corner } from '#shared/lexicon/types'

/** A card in a lesson: a small label above a short text that stands apart from the running text. */
defineProps<{
  title: string
  /** Set for a card about one of the three corners; it gets the badge and the colour of that corner. */
  corner?: Corner
}>()
</script>

<template>
  <div
    class="lesson-card not-first:mt-6 border-t-4 bg-elevated px-5 py-4"
    :class="corner ? `corner-${corner}` : 'border-inverted'"
  >
    <p class="label-caps flex items-center gap-2 text-toned">
      <CornerBadge
        v-if="corner"
        :corner="corner"
      />
      {{ title }}
    </p>
    <div class="lesson-card-body mt-2">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.corner-north {
  border-color: var(--color-tide-500);
}

.corner-south {
  border-color: var(--color-gold-500);
}

.corner-near {
  border-color: var(--color-ember-500);
}
</style>
