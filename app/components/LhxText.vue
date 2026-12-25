<script setup lang="ts">
/**
 * Inline Lhexian text. Always rendered with lang="x-lhx": the theme styles that language tag,
 * and screen readers do not mistake the text for another language.
 */
withDefaults(defineProps<{
  /** The element to render. */
  as?: string
}>(), {
  as: 'span',
})
</script>

<template>
  <component
    :is="as"
    :lang="LHX_LANG"
  >
    <slot />
  </component>
</template>
