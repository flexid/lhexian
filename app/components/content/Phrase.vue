<script setup lang="ts">
/** A Lhexian sentence with its translation underneath, as an example that stands on its own line. */
defineProps<{
  lx: string
}>()
</script>

<template>
  <div class="phrase my-4 border-l-4 border-gold-500 pl-4">
    <LxText
      as="p"
      class="text-xl"
    >
      {{ lx }}
    </LxText>
    <p class="text-toned">
      <slot mdc-unwrap="p" />
    </p>
  </div>
</template>
