<script setup lang="ts">
/** A Lhexian sentence with its translation underneath, as an example that stands on its own line. */
defineProps<{
  lhx: string
}>()
</script>

<template>
  <div class="phrase my-4 border-l-4 border-gold-500 pl-4">
    <LhxText
      as="p"
      class="text-xl"
    >
      {{ lhx }}
    </LhxText>
    <p class="text-toned">
      <slot mdc-unwrap="p" />
    </p>
  </div>
</template>
