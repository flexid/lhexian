<script setup lang="ts">
/** A row of small tiles, one per word: a list that reads faster than a table of two columns. */
withDefaults(defineProps<{
  /** The words, each as `[Lhexian, meaning]`. */
  items: [string, string][]
  /** Which of the two leads the tile. Numbers read better with the digit first. */
  first?: 'lhx' | 'meaning'
}>(), {
  first: 'lhx',
})
</script>

<template>
  <ul class="my-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
    <li
      v-for="(item, index) in items"
      :key="index"
      class="flex flex-col bg-elevated px-3 py-2"
      :class="first === 'meaning' ? 'flex-col-reverse' : ''"
    >
      <LhxText class="text-lg">
        {{ item[0] }}
      </LhxText>
      <span
        class="text-sm text-toned"
        :class="first === 'meaning' ? 'label-caps text-muted' : ''"
      >{{ item[1] }}</span>
    </li>
  </ul>
</template>
