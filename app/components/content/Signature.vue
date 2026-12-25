<script setup lang="ts">
/** The closing line of a letter: a Lhexian greeting and who signs. */
defineProps<{
  lx: string
}>()
</script>

<template>
  <p class="mt-10 border-t border-default pt-4 text-right">
    <LxText class="block text-2xl">
      {{ lx }}
    </LxText>
    <span class="text-sm text-muted"><slot mdc-unwrap="p" /></span>
  </p>
</template>
