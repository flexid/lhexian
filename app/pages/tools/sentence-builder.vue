<script setup lang="ts">
import { TENSES } from '#lhx'
import type { BuiltSentence, SentenceWord, Tense } from '#lhx'
import { readWord } from '#shared/lexicon/forms'

/**
 * The sentence builder: choose the time, who, what, the verb, a denial or a question, and see the
 * sentence in the order of the language, with the build-up word by word.
 */
const { t, locale } = useI18n()
const localePath = useLocalePath()
const grammar = useGrammar()
const lexicon = useLexicon()

const VERBS = ['drikken', 'traverken', 'vagen', 'amon']
const TIMES = ['alyer', 'vandia', 'morganya', 'nau']
const NO_QUESTION = 'none'
const YES_NO = 'yesNo'

const verb = useQueryField('verb', VERBS[0]!)
const time = ref('vandia')
const tense = ref<Tense>('present')
const subject = ref(phraseFields({ kind: 'nos' }))
const complement = ref(phraseFields())
const object = ref(phraseFields({ kind: NOUN_PHRASE, stem: 'pjør', adjective: 'frikil' }))
const dropSubject = ref(false)
const negation = ref(false)
const atAll = ref(false)
const question = ref<string>(NO_QUESTION)

const tenseItems = computed(() => TENSES.map(value => ({ value, label: t(`grammar.tense.${value}`) })))
const questionItems = computed(() => [
  { value: NO_QUESTION, label: t('tools.sentenceBuilder.noQuestion') },
  { value: YES_NO, label: t('tools.sentenceBuilder.yesNo', { tag: grammar.rules.syntax.questionTag }) },
  ...Object.entries(grammar.rules.questionWords).map(([lhx, nl]) => ({ value: lhx, label: `${lhx} · ${nl}` })),
])

/** The ending of the verb only shows the person for a pronoun in the present. */
const canDropSubject = computed(() => tense.value === 'present' && subject.value.kind !== NOUN_PHRASE)

/** What stops the sentence from being built, as the key of the text that says so. */
const problem = computed(() => {
  if (!grammar.conjugate(verb.value)) return 'tools.conjugator.notAVerb'
  if ([subject.value, complement.value, object.value].some(phraseIsIncomplete)) return 'tools.nounBuilder.notAWord'
  if (time.value.trim() !== '' && !/^\p{L}+$/u.test(time.value.trim())) return 'tools.nounBuilder.notAWord'
  return undefined
})

const sentence = computed<BuiltSentence | undefined>(() => {
  if (problem.value) return undefined
  const extra = toPhrase(complement.value)
  return grammar.buildSentence({
    time: time.value,
    subject: toPhrase(subject.value)!,
    dropSubject: dropSubject.value,
    complements: extra ? [extra] : [],
    object: toPhrase(object.value),
    verb: verb.value,
    tense: tense.value,
    negation: negation.value,
    atAll: atAll.value,
    question: question.value === NO_QUESTION ? undefined : question.value,
  })
})

/** The rules the sentence shows, as the keys of the texts that explain them. */
const notes = computed(() => {
  const built = sentence.value
  if (!built) return []
  const has = (role: string) => built.parts.some(part => part.role === role)
  const helpers = built.parts.find(part => part.role === 'verb')!.words.length > 1
  return [
    'verbLast',
    ...(built.subjectDropped ? ['subjectDropped'] : tense.value === 'present' ? [] : ['subjectNamed']),
    ...(subject.value.kind === NOUN_PHRASE && tense.value === 'present' ? ['thirdPerson'] : []),
    ...(helpers ? ['helper'] : []),
    ...(has('negation') ? ['negation'] : []),
    ...(has('emphasis') ? ['atAll'] : []),
    ...(has('tag') ? ['yesNo'] : []),
    ...(has('question') ? ['questionWord'] : []),
  ]
})

/** The word to look up for a word of the sentence: its stem, or the verb it is a form of. */
function lemmaOf(word: SentenceWord, role: string): string {
  if (role === 'verb' && word.parts.length > 1) return grammar.conjugate(verb.value)!.infinitive
  return word.parts[0]!.text
}

/** What every word means, looked up in the browser. The sentence does not wait for it. */
const { data: meanings } = useLazyAsyncData(
  () => `sentence-builder-${sentence.value?.text}`,
  async () => {
    const found: Record<string, { gloss?: string, headwords: string[] }> = {}
    for (const part of sentence.value?.parts ?? []) {
      for (const word of part.words) {
        const lemma = lemmaOf(word, part.role)
        if (found[lemma]) continue
        const readings = await readWord(lexicon, grammar, lemma)
        const reading = readings.find(candidate => candidate.lemma === lemma) ?? readings[0]
        found[lemma] = { gloss: reading?.analysis?.gloss, headwords: reading?.headwords.slice(0, 3).map(headword => headword.nl) ?? [] }
      }
    }
    return found
  },
  { server: false, watch: [() => sentence.value?.text] },
)
</script>

<template>
  <ToolPage tool="sentenceBuilder">
    <div class="mt-8 grid gap-4 sm:grid-cols-2">
      <UFormField
        :label="t('tools.sentenceBuilder.verb')"
        :help="t('tools.conjugator.fieldHelp')"
      >
        <UInput
          v-model="verb"
          size="xl"
          class="w-full"
          :lang="LHX_LANG"
          autocapitalize="off"
          autocomplete="off"
          spellcheck="false"
        />
      </UFormField>
      <UFormField :label="t('tools.sentenceBuilder.tense')">
        <USelect
          v-model="tense"
          size="xl"
          class="w-full"
          :items="tenseItems"
        />
      </UFormField>
    </div>
    <p class="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
      {{ t('tools.tryOne') }}
      <UButton
        v-for="example in VERBS"
        :key="example"
        size="xs"
        color="neutral"
        variant="outline"
        :lang="LHX_LANG"
        :label="example"
        @click="verb = example"
      />
    </p>

    <div class="mt-8 space-y-6">
      <SentencePhraseFields
        v-model="subject"
        :legend="t('tools.sentenceBuilder.role.subject')"
      />
      <UCheckbox
        v-model="dropSubject"
        :disabled="!canDropSubject"
        :label="t('tools.sentenceBuilder.dropSubject')"
        :description="t('tools.sentenceBuilder.dropSubjectHelp')"
      />
      <SentencePhraseFields
        v-model="object"
        optional
        :legend="t('tools.sentenceBuilder.role.object')"
      />
      <SentencePhraseFields
        v-model="complement"
        optional
        with-postposition
        :legend="t('tools.sentenceBuilder.role.complement')"
        :help="t('tools.sentenceBuilder.complementHelp')"
      />

      <fieldset class="border-t border-default pt-4">
        <legend class="float-left mb-3 w-full font-serif text-xl font-bold text-highlighted">
          {{ t('tools.sentenceBuilder.around') }}
        </legend>
        <div class="clear-both grid gap-4 sm:grid-cols-2">
          <UFormField :label="t('tools.sentenceBuilder.role.time')">
            <UInput
              v-model="time"
              class="w-full"
              :lang="LHX_LANG"
              autocapitalize="off"
              autocomplete="off"
              spellcheck="false"
            />
            <span class="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
              <UButton
                v-for="example in TIMES"
                :key="example"
                size="xs"
                color="neutral"
                variant="outline"
                :lang="LHX_LANG"
                :label="example"
                @click="time = example"
              />
              <UButton
                size="xs"
                color="neutral"
                variant="ghost"
                :label="t('tools.sentenceBuilder.none')"
                @click="time = ''"
              />
            </span>
          </UFormField>
          <UFormField
            :label="t('tools.sentenceBuilder.question')"
            :help="locale === 'nl' ? undefined : t('grammar.dutchMeanings')"
          >
            <USelect
              v-model="question"
              class="w-full"
              :items="questionItems"
            />
          </UFormField>
          <UCheckbox
            v-model="negation"
            :label="t('tools.sentenceBuilder.negation', { word: grammar.rules.verbs.negation })"
          />
          <UCheckbox
            v-model="atAll"
            :disabled="!negation"
            :label="t('tools.sentenceBuilder.atAll', { word: grammar.rules.syntax.atAll })"
          />
        </div>
      </fieldset>
    </div>

    <div
      v-if="problem"
      class="mt-8 border-l-4 border-gold-500 bg-elevated px-5 py-4"
      role="status"
    >
      {{ t(problem) }}
    </div>

    <template v-else-if="sentence">
      <section
        class="mt-8 border-t-4 border-inverted bg-elevated px-6 py-5"
        aria-labelledby="result-title"
      >
        <h2
          id="result-title"
          class="label-caps text-secondary"
        >
          {{ t('tools.result') }}
        </h2>
        <p
          class="mt-1 flex flex-wrap items-center gap-x-3 text-3xl break-words sm:text-4xl"
          aria-live="polite"
        >
          <LhxText
            class="font-serif font-bold"
            data-testid="built-sentence"
          >
            {{ sentence.text }}
          </LhxText>
          <CopyButton :text="sentence.text" />
        </p>
        <p class="mt-2 text-toned">
          <span class="sr-only">{{ t('phrasebook.pronunciation') }}: </span>
          <span
            lang="nl"
            class="italic"
          >{{ grammar.respell(sentence.text) }}</span>
        </p>
        <UButton
          class="mt-4"
          color="neutral"
          variant="outline"
          icon="i-lucide-split"
          :to="{ path: localePath('/tools/analyser'), query: { text: sentence.text } }"
          :label="t('tools.sentenceBuilder.analyse')"
        />
      </section>

      <section
        class="mt-10"
        aria-labelledby="build-up-title"
      >
        <h2
          id="build-up-title"
          class="text-2xl"
        >
          {{ t('tools.sentenceBuilder.buildUp') }}
        </h2>
        <ol class="mt-4 space-y-3">
          <li
            v-for="(part, index) in sentence.parts"
            :key="index"
            class="grid gap-x-6 gap-y-2 border-b border-default pb-3 sm:grid-cols-[8rem_1fr]"
            data-testid="sentence-part"
          >
            <span class="label-caps pt-1 text-secondary">{{ t(`tools.sentenceBuilder.role.${part.role}`) }}</span>
            <ul class="space-y-3">
              <li
                v-for="(word, wordIndex) in part.words"
                :key="wordIndex"
              >
                <WordChain
                  v-if="word.parts.length > 1"
                  :parts="word.parts"
                />
                <LhxText
                  v-else
                  class="text-lg font-semibold"
                >
                  {{ word.text }}
                </LhxText>
                <span
                  v-if="meanings?.[lemmaOf(word, part.role)]?.gloss || meanings?.[lemmaOf(word, part.role)]?.headwords.length"
                  class="ms-0 block text-sm text-muted"
                  lang="nl"
                >{{ meanings[lemmaOf(word, part.role)]!.gloss ?? meanings[lemmaOf(word, part.role)]!.headwords.join(', ') }}</span>
              </li>
            </ul>
          </li>
        </ol>
      </section>

      <section
        class="mt-10"
        aria-labelledby="why-title"
      >
        <h2
          id="why-title"
          class="text-2xl"
        >
          {{ t('tools.sentenceBuilder.why') }}
        </h2>
        <ul class="mt-3 list-disc space-y-1 ps-5 text-toned">
          <li
            v-for="note in notes"
            :key="note"
          >
            {{ t(`tools.sentenceBuilder.notes.${note}`, { negation: grammar.rules.verbs.negation, atAll: grammar.rules.syntax.atAll, tag: grammar.rules.syntax.questionTag }) }}
          </li>
        </ul>
        <p class="mt-4">
          <NuxtLink
            :to="localePath('/learn/sentences')"
            class="underline decoration-primary underline-offset-4"
          >{{ t('tools.sentenceBuilder.lesson') }}</NuxtLink>
        </p>
      </section>
    </template>
  </ToolPage>
</template>
