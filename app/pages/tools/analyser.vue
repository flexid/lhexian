<script setup lang="ts">
import { readWord } from '#shared/lexicon/forms'

/** The analyser: paste a Lhexian sentence and see, word by word, the base word and what was glued to it. */
const { t, locale } = useI18n()
const localePath = useLocalePath()
const grammar = useGrammar()
const lexicon = useLexicon()

const EXAMPLE = 'Pjørlenkeers nessesitamos.'
/** A sentence, not a book: every word costs a few lookups. */
const MAX_WORDS = 40

const text = useQueryField('text', EXAMPLE)
const draft = ref(text.value)
watch(text, (value) => {
  draft.value = value
})

const { data: words, status } = await useAsyncData(
  () => `analyser-${text.value}`,
  async () => {
    const tokens = grammar.tokenise(text.value).filter(token => token.word).slice(0, MAX_WORDS)
    return Promise.all(tokens.map(async token => ({ word: token.text, readings: await readWord(lexicon, grammar, token.text) })))
  },
  { watch: [text] },
)
</script>

<template>
  <ToolPage tool="analyser">
    <form
      class="mt-8"
      @submit.prevent="text = draft"
    >
      <UFormField
        :label="t('tools.analyser.field')"
        :help="t('tools.analyser.fieldHelp', { count: MAX_WORDS })"
      >
        <UTextarea
          v-model="draft"
          size="xl"
          class="w-full"
          :rows="2"
          autoresize
          :lang="LHX_LANG"
          autocapitalize="off"
          spellcheck="false"
          @keydown.enter.exact.prevent="text = draft"
        />
      </UFormField>
      <UButton
        class="mt-3"
        type="submit"
        icon="i-lucide-split"
        :loading="status === 'pending'"
        :label="t('tools.analyser.submit')"
      />
    </form>

    <section
      class="mt-8"
      :aria-label="t('tools.result')"
      aria-live="polite"
    >
      <ol class="space-y-4">
        <li
          v-for="(item, index) in words ?? []"
          :key="`${index}-${item.word}`"
          class="border-t-4 border-inverted bg-elevated px-5 py-4"
          data-testid="analysed-word"
        >
          <h2 class="text-2xl">
            <LhxText>{{ item.word }}</LhxText>
          </h2>

          <p
            v-if="item.readings.length === 0"
            class="mt-2 text-toned"
          >
            {{ t('tools.analyser.unknown') }}
          </p>

          <ul class="mt-2 space-y-4">
            <li
              v-for="(reading, readingIndex) in item.readings"
              :key="readingIndex"
              :class="readingIndex > 0 ? 'border-t border-default pt-3' : ''"
            >
              <p
                v-if="readingIndex > 0"
                class="label-caps mb-2 text-muted"
              >
                {{ t('tools.analyser.or') }}
              </p>
              <WordChain
                v-if="reading.analysis && reading.analysis.parts.length > 1"
                class="mb-2"
                :parts="reading.analysis.parts"
              />
              <p class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <LhxText class="text-lg font-semibold">
                  {{ reading.lemma }}
                </LhxText>
                <span
                  v-if="reading.analysis?.category"
                  class="text-sm text-muted"
                >{{ t(`grammar.category.${reading.analysis.category}`) }}</span>
                <span
                  v-else-if="reading.analysis?.parts.length === 1 && reading.analysis.parts[0]!.role !== 'word'"
                  class="text-sm text-muted"
                >{{ t(`grammar.role.${reading.analysis.parts[0]!.role}`) }}</span>
                <span
                  v-if="reading.analysis?.value !== undefined"
                  class="font-semibold text-highlighted"
                >{{ reading.analysis.value }}</span>
                <span
                  v-if="reading.analysis?.gloss && locale === 'nl'"
                  lang="nl"
                >{{ reading.analysis.gloss }}</span>
                <template
                  v-for="headword in reading.headwords"
                  :key="headword.nl"
                >
                  <NuxtLink
                    :to="localePath(wordPath(headword.nl))"
                    class="underline decoration-primary underline-offset-4"
                  ><span lang="nl">{{ headword.nl }}</span> <span class="text-sm text-muted">({{ t(`pos.${headword.pos}`) }})</span></NuxtLink>
                </template>
              </p>
            </li>
          </ul>
        </li>
      </ol>
      <p
        v-if="words && words.length === 0"
        class="border-l-4 border-gold-500 bg-elevated px-5 py-4"
      >
        {{ t('tools.analyser.empty') }}
      </p>
    </section>
  </ToolPage>
</template>
