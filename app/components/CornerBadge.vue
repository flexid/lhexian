<script setup lang="ts">
import type { Corner } from '#shared/lexicon/types'

/**
 * One of the three corners a word draws on, shown as a small lettered badge in the colour of that corner
 * (blue for the north, gold for the south, red for nearby), as in the manual.
 */
defineProps<{
  corner: Corner
}>()

const { t } = useI18n()
</script>

<template>
  <span
    class="corner-badge"
    :class="`corner-${corner}`"
  >
    <span aria-hidden="true">{{ t(`corner.${corner}.letter`) }}</span>
    <span class="sr-only">{{ t(`corner.${corner}.name`) }}</span>
  </span>
</template>

<style scoped>
.corner-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
}

/* Text colours are chosen for contrast on each background. */
.corner-north {
  background: var(--color-tide-500);
  color: #fff;
}

.corner-south {
  background: var(--color-gold-400);
  color: var(--color-ink-900);
}

.corner-near {
  background: var(--color-ember-600);
  color: #fff;
}
</style>
