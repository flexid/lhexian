<script setup lang="ts">
import { KINDS } from '#shared/lexicon/types'
import type { Kind, LexiconStats } from '#shared/lexicon/types'

type Countable = 'entries' | 'lhxWords' | 'withGloss' | Kind

/** The dictionary in numbers: each row is a count from the dictionary itself and the words that go with it. */
const props = defineProps<{
  /** The rows, each as `[what is counted, label]`. A kind of word (`compound`) counts the words of that kind. */
  rows: [Countable, string][]
}>()

const formats = useFormatLocale()
const lexicon = useLexicon()
const { data: stats } = await useAsyncData('dictionary-stats', async () => (await lexicon.index()).stats)

const isKind = (key: Countable): key is Kind => (KINDS as readonly string[]).includes(key)
const count = (stats: LexiconStats, key: Countable) => (isKind(key) ? stats.kinds[key] : stats[key])

const counted = computed(() => props.rows.map(([key, label]) => ({
  label,
  count: stats.value ? count(stats.value, key).toLocaleString(formats.value) : '',
})))
</script>

<template>
  <dl class="fact-list">
    <div
      v-for="row in counted"
      :key="row.label"
    >
      <dt>{{ row.count }}</dt>
      <dd>{{ row.label }}</dd>
    </div>
  </dl>
</template>
