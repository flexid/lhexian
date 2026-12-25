<script setup lang="ts">
import { POS_LABELS } from '#shared/dictionary/layout'
import type { PartOfSpeech } from '#shared/lexicon/types'

/** The abbreviations of the word classes in the printed dictionary, each with what it stands for. */
const props = withDefaults(defineProps<{
  /** Another explanation than the name of the word class, per word class. */
  notes?: Partial<Record<PartOfSpeech, string>>
}>(), {
  notes: () => ({}),
})

const { t } = useI18n()
const dutch = useDutchLang()

const rows = computed(() => (Object.entries(POS_LABELS) as [PartOfSpeech, string][])
  .map(([pos, label]) => ({ label, name: props.notes[pos] ?? t(`pos.${pos}`) })))
</script>

<template>
  <dl class="fact-list">
    <div
      v-for="row in rows"
      :key="row.label"
    >
      <dt :lang="dutch">
        {{ row.label }}
      </dt>
      <dd>{{ row.name }}</dd>
    </div>
  </dl>
</template>
