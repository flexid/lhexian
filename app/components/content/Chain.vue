<script setup lang="ts">
/**
 * A word or a sentence as the chain it is built from: every link in a box with what it does underneath,
 * followed by the result and what it means.
 */
withDefaults(defineProps<{
  /** The links, each as `[text, label]`. */
  parts: [string, string][]
  result?: string
  meaning?: string
  /** `plus` glues the links into one word; `none` sets them next to each other, as words in a sentence. */
  join?: 'plus' | 'none'
}>(), {
  join: 'plus',
})
</script>

<template>
  <div
    class="my-6 bg-elevated px-5 py-4"
    data-keep
  >
    <ol class="flex flex-wrap items-start gap-x-1.5 gap-y-3">
      <li
        v-for="(part, index) in parts"
        :key="index"
        class="flex items-start gap-1.5"
      >
        <span
          v-if="index > 0 && join === 'plus'"
          class="pt-1.5 font-serif font-bold text-muted"
          aria-hidden="true"
        >+</span>
        <span class="flex flex-col items-center">
          <LhxText
            class="border border-accented bg-default px-2 py-1 text-lg"
            :data-piece="join === 'plus' ? '' : undefined"
          >{{ part[0] }}</LhxText>
          <span class="mt-1 max-w-28 text-center text-xs text-muted">{{ part[1] }}</span>
        </span>
      </li>
    </ol>
    <p
      v-if="result"
      class="mt-4 flex flex-wrap items-baseline gap-x-3"
    >
      <span
        class="font-serif font-bold text-muted"
        aria-hidden="true"
      >=</span>
      <LhxText class="text-2xl">
        {{ result }}
      </LhxText>
      <span
        v-if="meaning"
        class="text-toned"
      >{{ meaning }}</span>
    </p>
  </div>
</template>
