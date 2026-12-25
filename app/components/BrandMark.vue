<script setup lang="ts">
/**
 * The Lhexian mark: three overlapping circles in blue, gold and red.
 * Decorative by default; pass `title` when the mark stands on its own and needs a text alternative.
 */
defineProps<{
  title?: string
}>()
</script>

<template>
  <svg
    class="brand-mark"
    viewBox="50 35 530 525"
    xmlns="http://www.w3.org/2000/svg"
    :role="title ? 'img' : undefined"
    :aria-label="title"
    :aria-hidden="title ? undefined : 'true'"
    focusable="false"
  >
    <circle
      cx="230"
      cy="215"
      r="170"
      fill="var(--lhx-mark-blue)"
    />
    <circle
      cx="400"
      cy="235"
      r="170"
      fill="var(--lhx-mark-gold)"
    />
    <circle
      cx="300"
      cy="380"
      r="170"
      fill="var(--lhx-mark-red)"
    />
  </svg>
</template>

<style scoped>
/* The circles blend with each other, not with the page behind them. */
.brand-mark {
  isolation: isolate;
}

.brand-mark circle {
  mix-blend-mode: multiply;
}

/* The whole selector sits inside :global(): Vue would otherwise drop everything after it. */
:global(.dark .brand-mark circle) {
  mix-blend-mode: screen;
}
</style>
