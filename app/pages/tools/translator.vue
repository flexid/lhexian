<script setup lang="ts">
import phrasebook from '#build/language/phrasebook.mjs'
import { issueFormUrl } from '#shared/contribute/forms'
import { glossText } from '#shared/translator/gloss'
import { createTranslator } from '#shared/translator/translate'

/**
 * The rough translator. Dutch → Lhexian looks the words up, puts the verb last and glues on what the rules
 * glue on; Lhexian → Dutch reads every word with the analyser. Both run in the browser, and neither
 * understands the sentence, so the result always carries the label "rough translation".
 */
const { t, locale } = useI18n()
const localePath = useLocalePath()
const grammar = useGrammar()
const lexicon = useLexicon()
const dutch = useDutchLang()
const { repoUrl } = useRuntimeConfig().public

const EXAMPLE = 'Vandaag drinken wij koud bier.'
const LHX_EXAMPLE = 'Vandia nos frikil pjør drikkamos.'
const EXAMPLES = ['Ik wil koffie drinken.', 'Morgen gaan wij naar de stad.', 'Waar is de trein?', 'Er is geen bier.']
/** A few sentences, not a book: every word costs a few lookups. */
const MAX_LENGTH = 400
const MAX_WORDS = 40

/** Where the translation goes: to Lhexian or to Dutch. */
const direction = useQueryField('to', 'lhx')
const text = useQueryField('text', EXAMPLE)
const dropSubject = ref(false)
const toLhexian = computed(() => direction.value !== 'nl')

/** The text that is translated; the other direction has an example of its own. */
const input = computed(() => (!toLhexian.value && text.value === EXAMPLE ? LHX_EXAMPLE : text.value))
const draft = ref(input.value)
watch(input, (value) => {
  draft.value = value
})

const translator = createTranslator(lexicon, grammar, phrasebook.flatMap(group => group.phrases))

const { data: result, status } = await useAsyncData(
  () => `translator-${direction.value}-${dropSubject.value}-${input.value}`,
  async () => {
    const limited = input.value.slice(0, MAX_LENGTH)
    return toLhexian.value
      ? { translation: await translator.translate(limited, { dropSubject: dropSubject.value }), gloss: undefined }
      : { translation: undefined, gloss: await glossText(lexicon, grammar, limited, MAX_WORDS) }
  },
  { watch: [input, direction, dropSubject] },
)

const translation = computed(() => result.value?.translation)
const gloss = computed(() => result.value?.gloss)

function submit() {
  text.value = draft.value.trim()
}

/** Turns the translator around; a translation into Lhexian becomes the text to read back. */
function swap() {
  if (toLhexian.value) {
    const back = translation.value?.text.replace(/[[\]]/g, '') ?? ''
    direction.value = 'nl'
    text.value = back || EXAMPLE
  }
  else {
    direction.value = 'lhx'
    text.value = EXAMPLE
  }
}

/** A sentence as the pieces to show: Lhexian, and between square brackets the Dutch that was not found. */
function segments(sentence: string): { text: string, missing: boolean }[] {
  return sentence.split(/(\[[^\]]+\])/).filter(Boolean).map(part => ({ text: part, missing: part.startsWith('[') }))
}

/** The rules the translation applied, without repeats over the sentences. */
const notes = computed(() => [...new Set(translation.value?.sentences.flatMap(sentence => sentence.notes) ?? [])])
const leftOut = computed(() => [...new Set(translation.value?.sentences.flatMap(sentence => sentence.leftOut) ?? [])])
const noteValues = computed(() => ({
  negation: grammar.rules.verbs.negation,
  tag: grammar.rules.syntax.questionTag,
  existential: grammar.rules.existential.present,
  passive: grammar.rules.verbs.passive,
  agent: grammar.rules.verbs.passiveAgent,
}))

const proposeUrl = (word: string) => issueFormUrl(repoUrl, 'newWord', { title: `New word: ${word}`, headword: word })
</script>

<template>
  <ToolPage tool="translator">
    <p
      v-if="locale !== 'nl'"
      class="mt-4 border-l-4 border-gold-500 bg-elevated px-5 py-3 text-sm"
    >
      {{ t('tools.translator.dutchOnly') }}
    </p>

    <form
      class="mt-8"
      @submit.prevent="submit"
    >
      <div class="flex flex-wrap items-center gap-3">
        <p
          class="font-semibold text-highlighted"
          data-testid="direction"
        >
          {{ toLhexian ? t('tools.translator.toLhexian') : t('tools.translator.toDutch') }}
        </p>
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          icon="i-lucide-arrow-left-right"
          :label="t('tools.translator.swap')"
          @click="swap"
        />
      </div>
      <UFormField
        class="mt-3"
        :label="t('tools.translator.field')"
        :help="toLhexian ? t('tools.translator.helpDutch', { count: MAX_LENGTH }) : t('tools.translator.helpLhexian', { count: MAX_WORDS })"
      >
        <UTextarea
          v-model="draft"
          size="xl"
          class="w-full"
          :rows="2"
          autoresize
          :maxlength="MAX_LENGTH"
          :lang="toLhexian ? 'nl' : LHX_LANG"
          autocapitalize="off"
          spellcheck="false"
          @keydown.enter.exact.prevent="submit"
        />
      </UFormField>
      <div
        v-if="toLhexian"
        class="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted"
      >
        <span>{{ t('tools.tryOne') }}</span>
        <UButton
          v-for="example in EXAMPLES"
          :key="example"
          color="neutral"
          variant="outline"
          size="xs"
          lang="nl"
          :label="example"
          @click="text = example"
        />
      </div>
      <UCheckbox
        v-if="toLhexian"
        v-model="dropSubject"
        class="mt-4"
        :label="t('tools.translator.dropSubject')"
      />
      <UButton
        class="mt-4"
        type="submit"
        icon="i-lucide-languages"
        :loading="status === 'pending'"
        :label="t('tools.translator.submit')"
      />
    </form>

    <!-- Dutch → Lhexian -->
    <template v-if="translation">
      <p
        v-if="translation.sentences.length === 0"
        class="mt-8 border-l-4 border-gold-500 bg-elevated px-5 py-4"
        role="status"
      >
        {{ t('tools.translator.empty') }}
      </p>

      <template v-else>
        <section
          class="mt-8 border-t-4 border-inverted bg-elevated px-6 py-5"
          aria-labelledby="result-title"
        >
          <h2
            id="result-title"
            class="flex flex-wrap items-center gap-x-3 gap-y-1"
          >
            <span class="label-caps text-secondary">{{ t('tools.result') }}</span>
            <span
              class="border border-gold-500 bg-gold-500/15 px-2 py-0.5 font-sans text-sm font-semibold text-highlighted"
              data-testid="rough-label"
            >{{ t('tools.translator.rough') }}</span>
          </h2>
          <p
            class="mt-2 flex flex-wrap items-center gap-x-3 text-2xl break-words sm:text-3xl"
            aria-live="polite"
          >
            <span
              class="font-serif font-bold"
              data-testid="translation"
            >
              <template
                v-for="(sentence, sentenceIndex) in translation.sentences"
                :key="sentenceIndex"
              >
                <template v-if="sentenceIndex > 0">{{ ' ' }}</template>
                <template
                  v-for="(segment, segmentIndex) in segments(sentence.text)"
                  :key="segmentIndex"
                >
                  <span
                    v-if="segment.missing"
                    lang="nl"
                    class="font-sans text-xl font-normal text-muted"
                  >{{ segment.text }}</span>
                  <LhxText v-else>{{ segment.text }}</LhxText>
                </template>
              </template>
            </span>
            <CopyButton :text="translation.text" />
          </p>
          <p
            v-if="translation.missing.length === 0"
            class="mt-2 text-toned"
          >
            <span class="sr-only">{{ t('phrasebook.pronunciation') }}: </span>
            <span
              lang="nl"
              class="italic"
            >{{ grammar.respell(translation.text) }}</span>
          </p>
          <UButton
            class="mt-4"
            color="neutral"
            variant="outline"
            icon="i-lucide-split"
            :to="{ path: localePath('/tools/analyser'), query: { text: translation.text.replace(/[[\]]/g, '') } }"
            :label="t('tools.translator.analyse')"
          />
        </section>

        <section
          v-if="translation.missing.length > 0"
          class="mt-6 border-l-4 border-ember-500 bg-elevated px-5 py-4"
          aria-labelledby="missing-title"
          data-testid="missing-words"
        >
          <h2
            id="missing-title"
            class="text-xl"
          >
            {{ t('tools.translator.missingTitle') }}
          </h2>
          <p class="mt-1 text-toned">
            {{ t('tools.translator.missingText') }}
          </p>
          <ul class="mt-3 flex flex-wrap gap-2">
            <li
              v-for="word in translation.missing"
              :key="word"
            >
              <UButton
                color="neutral"
                variant="outline"
                size="sm"
                icon="i-lucide-plus"
                target="_blank"
                :to="proposeUrl(word)"
              >
                <i18n-t
                  keypath="tools.translator.propose"
                  scope="global"
                  tag="span"
                >
                  <template #word>
                    <span lang="nl">{{ word }}</span>
                  </template>
                </i18n-t>
              </UButton>
            </li>
          </ul>
        </section>

        <section
          class="mt-10"
          aria-labelledby="pieces-title"
        >
          <h2
            id="pieces-title"
            class="text-2xl"
          >
            {{ t('tools.translator.pieces') }}
          </h2>
          <ol class="mt-4">
            <template
              v-for="(sentence, sentenceIndex) in translation.sentences"
              :key="sentenceIndex"
            >
              <li
                v-for="(piece, pieceIndex) in sentence.pieces"
                :key="`${sentenceIndex}-${pieceIndex}`"
                class="grid gap-x-6 gap-y-1 border-b border-default py-3 sm:grid-cols-[14rem_1fr]"
                data-testid="translated-piece"
              >
                <p
                  lang="nl"
                  class="text-toned"
                >
                  {{ piece.source.join(' ') }}
                </p>
                <div>
                  <p class="flex flex-wrap items-baseline gap-x-3">
                    <span
                      v-if="piece.kind === 'missing'"
                      class="text-muted"
                    >{{ t('tools.translator.notFound') }}</span>
                    <NuxtLink
                      v-else-if="piece.headword"
                      :to="localePath(wordPath(piece.headword))"
                      class="text-lg font-semibold underline decoration-primary underline-offset-4"
                    ><LhxText>{{ piece.text }}</LhxText></NuxtLink>
                    <LhxText
                      v-else-if="piece.kind !== 'name'"
                      class="text-lg font-semibold"
                    >
                      {{ piece.text }}
                    </LhxText>
                    <span
                      v-else
                      class="text-lg font-semibold"
                    >{{ piece.text }}</span>
                    <span
                      v-if="sentence.phrase"
                      class="text-sm text-muted"
                    >{{ t('tools.translator.fromPhrasebook') }}</span>
                    <span
                      v-else-if="piece.kind === 'name'"
                      class="text-sm text-muted"
                    >{{ t('tools.translator.name') }}</span>
                  </p>
                  <p
                    v-if="piece.alternatives.length > 0"
                    class="mt-1 text-sm text-toned"
                  >
                    {{ t('tools.translator.also') }}
                    <template
                      v-for="(alternative, alternativeIndex) in piece.alternatives"
                      :key="alternative.lhx"
                    >
                      <template v-if="alternativeIndex > 0">
                        ,
                      </template>
                      <LhxText class="font-semibold">
                        {{ alternative.lhx }}
                      </LhxText>
                      (<span lang="nl">{{ alternative.nl }}</span>)
                    </template>
                  </p>
                </div>
              </li>
            </template>
          </ol>
          <p
            v-if="leftOut.length > 0"
            class="mt-3 text-sm text-toned"
          >
            {{ t('tools.translator.leftOut') }}
            <span lang="nl">{{ leftOut.join(', ') }}</span>
          </p>
        </section>

        <section
          v-if="notes.length > 0"
          class="mt-10"
          aria-labelledby="did-title"
        >
          <h2
            id="did-title"
            class="text-2xl"
          >
            {{ t('tools.translator.did') }}
          </h2>
          <ul class="mt-3 list-disc space-y-2 pl-5">
            <li
              v-for="note in notes"
              :key="note"
            >
              {{ t(`tools.translator.notes.${note}`, noteValues) }}
            </li>
          </ul>
        </section>
      </template>
    </template>

    <!-- Lhexian → Dutch -->
    <template v-else-if="gloss">
      <p
        v-if="gloss.words.length === 0"
        class="mt-8 border-l-4 border-gold-500 bg-elevated px-5 py-4"
        role="status"
      >
        {{ t('tools.translator.empty') }}
      </p>
      <section
        v-else
        class="mt-8 border-t-4 border-inverted bg-elevated px-6 py-5"
        aria-labelledby="gloss-title"
      >
        <h2
          id="gloss-title"
          class="flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="label-caps text-secondary">{{ t('tools.result') }}</span>
          <span
            class="border border-gold-500 bg-gold-500/15 px-2 py-0.5 font-sans text-sm font-semibold text-highlighted"
            data-testid="rough-label"
          >{{ t('tools.translator.rough') }}</span>
          <span class="font-sans text-sm font-normal text-muted">{{ t('tools.translator.wordForWord') }}</span>
        </h2>
        <ol
          class="mt-4 flex flex-wrap gap-x-5 gap-y-4"
          aria-live="polite"
        >
          <li
            v-for="(word, index) in gloss.words"
            :key="`${index}-${word.text}`"
            class="flex flex-col"
            data-testid="glossed-word"
          >
            <LhxText class="font-serif text-2xl font-bold">
              {{ word.text }}
            </LhxText>
            <NuxtLink
              v-if="word.headword"
              :to="localePath(wordPath(word.headword))"
              class="underline decoration-primary underline-offset-4"
              :lang="dutch"
            >{{ word.nl.join(', ') }}</NuxtLink>
            <span
              v-else-if="word.nl.length > 0"
              :lang="dutch"
            >{{ word.nl.join(', ') }}</span>
            <span
              v-else
              class="text-muted"
            >{{ t('tools.translator.notFound') }}</span>
            <span
              v-if="word.parts.length > 1"
              class="text-sm text-muted"
            >
              <LhxText>{{ word.parts.map(part => part.text).join(' + ') }}</LhxText>
            </span>
          </li>
        </ol>
        <p
          v-if="gloss.cut"
          class="mt-4 text-sm text-toned"
        >
          {{ t('tools.translator.cut', { count: MAX_WORDS }) }}
        </p>
        <UButton
          class="mt-5"
          color="neutral"
          variant="outline"
          icon="i-lucide-split"
          :to="{ path: localePath('/tools/analyser'), query: { text: input } }"
          :label="t('tools.translator.analyseAll')"
        />
      </section>
    </template>

    <section
      class="mt-10"
      aria-labelledby="limits-title"
    >
      <h2
        id="limits-title"
        class="text-2xl"
      >
        {{ t('tools.translator.limitsTitle') }}
      </h2>
      <p class="mt-3 text-toned">
        {{ t('tools.translator.limits') }}
      </p>
      <p class="mt-3">
        <NuxtLink
          :to="localePath('/learn/sentences')"
          class="underline decoration-primary underline-offset-4"
        >{{ t('tools.sentenceBuilder.lesson') }}</NuxtLink>
      </p>
    </section>
  </ToolPage>
</template>
