<script setup lang="ts">
/**
 * A sentence taken apart word by word: every Lhexian word with its parts above what each part means,
 * then the whole translation and a note on the rules at work.
 */
defineProps<{
  number?: number
  /** The words, each as `[Lhexian, meaning]`, with a middle dot between the parts of a word. */
  words: [string, string][]
  translation: string
}>()
</script>

<template>
  <div
    class="my-6 flex gap-4 border-t border-default pt-4"
    data-keep
  >
    <span
      v-if="number"
      class="font-serif text-3xl font-black leading-none text-gold-600 dark:text-gold-400"
      aria-hidden="true"
    >{{ number }}</span>
    <div class="min-w-0">
      <ol class="flex flex-wrap gap-x-4 gap-y-3">
        <li
          v-for="(word, index) in words"
          :key="index"
          class="flex flex-col"
        >
          <LhxText class="text-lg">
            {{ word[0] }}
          </LhxText>
          <span class="text-xs text-muted">{{ word[1] }}</span>
        </li>
      </ol>
      <p class="mt-3 font-medium text-highlighted">
        {{ translation }}
      </p>
      <p class="mt-1 text-sm text-toned">
        <slot mdc-unwrap="p" />
      </p>
    </div>
  </div>
</template>
