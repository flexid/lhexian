<script setup lang="ts">
/**
 * Lhexian inside a lesson: `:lhx[badjorlen]`. A letter, a beginning or an ending that is shown on its own
 * is marked as a piece, `:lhx[ø]{piece}`: it looks the same, and the check of the PDFs knows it is not a word.
 */
defineProps<{
  piece?: boolean
}>()
</script>

<template>
  <LhxText :data-piece="piece ? '' : undefined">
    <slot mdc-unwrap="p" />
  </LhxText>
</template>
