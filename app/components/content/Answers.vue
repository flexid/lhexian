<script setup lang="ts">
/** The answers of the written exercises, folded away until the reader asks for them. */
defineProps<{
  title: string
}>()
</script>

<template>
  <details class="answers my-6 border-t-4 border-inverted bg-elevated px-5 py-4">
    <summary class="label-caps cursor-pointer text-toned">
      {{ title }}
    </summary>
    <div class="mt-3">
      <slot />
    </div>
  </details>
</template>
