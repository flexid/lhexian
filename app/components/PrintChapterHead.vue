<script setup lang="ts">
/** The head of a chapter in a PDF: the number in gold, a small label and the title, then the lead. */
defineProps<{
  title: string
  description?: string
  /** The number of the chapter, for the chapters of the course. */
  chapter?: number
}>()

const { t } = useI18n()
</script>

<template>
  <header
    class="chapter-head"
    data-keep
  >
    <span
      v-if="chapter"
      class="chapter-number"
      aria-hidden="true"
    >{{ chapter }}</span>
    <div :class="chapter ? '' : 'chapter-plain'">
      <p
        v-if="chapter"
        class="chapter-label"
      >
        {{ t('learn.chapter', { number: chapter }) }}
      </p>
      <h1>{{ title }}</h1>
    </div>
  </header>
  <p
    v-if="description"
    class="chapter-lead"
  >
    {{ description }}
  </p>
</template>

<style scoped>
.chapter-head {
  display: flex;
  align-items: center;
  gap: 5mm;
  margin-bottom: 4mm;
}

.chapter-number {
  min-width: 15mm;
  border-right: 1.2pt solid var(--color-ink-900);
  padding-right: 5mm;
  font-family: var(--font-serif);
  font-size: 46pt;
  font-weight: 900;
  line-height: 0.9;
  color: var(--color-gold-500);
}

.chapter-plain {
  border-left: 1.2pt solid var(--color-ink-900);
  padding-left: 5mm;
}

.chapter-label {
  font-size: 7.5pt;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--color-ember-500);
}

h1 {
  margin-top: 0.8mm;
  font-size: 24pt;
  line-height: 1.1;
}

.chapter-lead {
  max-width: 150mm;
  margin-bottom: 5mm;
  font-size: 11.5pt;
  line-height: 1.45;
  color: var(--color-ink-900);
}
</style>
