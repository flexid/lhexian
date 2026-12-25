<script setup lang="ts">
/** The answers of the written exercises, folded away until the reader asks for them. */
defineProps<{
  title: string
}>()

// Paper cannot unfold anything: in a PDF the answers are simply there.
const printing = usePrinting()
</script>

<template>
  <div
    v-if="printing"
    class="answers my-6 border-t-4 border-inverted bg-elevated px-5 py-4"
    data-keep
  >
    <p class="label-caps text-toned">
      {{ title }}
    </p>
    <div class="mt-3">
      <slot />
    </div>
  </div>
  <details
    v-else
    class="answers my-6 border-t-4 border-inverted bg-elevated px-5 py-4"
  >
    <summary class="label-caps cursor-pointer text-toned">
      {{ title }}
    </summary>
    <div class="mt-3">
      <slot />
    </div>
  </details>
</template>
