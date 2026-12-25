<script setup lang="ts">
/** The closing line of a letter: a Lhexian greeting and who signs. */
defineProps<{
  lhx: string
}>()
</script>

<template>
  <p class="mt-10 border-t border-default pt-4 text-right">
    <LhxText class="block text-2xl">
      {{ lhx }}
    </LhxText>
    <span class="text-sm text-muted"><slot mdc-unwrap="p" /></span>
  </p>
</template>
