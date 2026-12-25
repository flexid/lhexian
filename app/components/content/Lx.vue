<script setup lang="ts">
/**
 * Lhexian inside a lesson: `:lx[badjorlen]`. A letter, a beginning or an ending that is shown on its own
 * is marked as a piece, `:lx[ø]{piece}`: it looks the same, and the check of the PDFs knows it is not a word.
 */
defineProps<{
  piece?: boolean
}>()
</script>

<template>
  <LxText :data-piece="piece ? '' : undefined">
    <slot mdc-unwrap="p" />
  </LxText>
</template>
