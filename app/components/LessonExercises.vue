<script setup lang="ts">
import examples from '#build/language/examples.mjs'
import phrasebook from '#build/language/phrasebook.mjs'
import { isRight, makeQuestions } from '#shared/exercises/questions'
import type { Question } from '#shared/exercises/questions'
import type { Translations } from '#shared/language/types'

/**
 * The exercises at the end of a lesson. Every question is made in the browser from the rules, the word
 * lists and the example sentences, so each round is different and none of it is written by hand.
 */
const props = defineProps<{
  plan: ExercisePlan
  /** The slug of the lesson, to find its example sentences. */
  slug: string
}>()

const { t } = useI18n()
const lexicon = useLexicon()
const grammar = useGrammar()
const dutch = useDutchLang()
const meanings = useMeanings()
/** The language the meanings of this round are in, when it is not the language of the page. */
const meaningLang = ref<string>()
/** What each postposition means, by the postposition without its hyphen. */
const postpositions = ref<Record<string, Meaning>>({})

const questions = ref<Question[]>([])
const position = ref(0)
const typed = ref('')
/** What the visitor answered to the current question; empty while it is still open. */
const given = ref<string>()
const right = ref(0)
const loading = ref(false)
const failed = ref(false)

const field = useTemplateRef<HTMLInputElement>('field')
const onwards = useTemplateRef<{ $el: HTMLElement }>('onwards')

const started = computed(() => questions.value.length > 0)
const finished = computed(() => started.value && position.value >= questions.value.length)
const question = computed(() => questions.value[position.value])
const wasRight = computed(() => given.value !== undefined && question.value !== undefined && isRight(given.value, question.value.answer))

function sentences(): { nl: string, lhx: string, tr?: Translations }[] {
  if (props.plan.sentences === 'phrasebook') return phrasebook.flatMap(group => group.phrases)
  if (props.plan.sentences === 'all') return examples.flatMap(chapter => chapter.sentences)
  return examples.filter(chapter => chapter.slug === props.slug).flatMap(chapter => chapter.sentences)
}

async function start() {
  loading.value = true
  failed.value = false
  try {
    const source = props.plan.words ?? 'core'
    const featured = await lexicon.featured()
    const words = featured.filter(entry => entry.source === source)
    postpositions.value = Object.fromEntries(featured
      .filter(entry => entry.pos === 'postposition')
      .map((entry) => {
        const { value, lang } = meanings.word(entry)
        return [entry.lhx.replace(/^-/, ''), { value: value[0]!, lang }]
      }))
    // A round is asked in one language: the first that has every word and every sentence of it. The questions
    // are made from whatever stands in the place of the Dutch meaning.
    const pool = sentences()
    const language = meanings.common([...words, ...pool])
    meaningLang.value = language.lang
    function inLanguage<T>(dutch: T, translated: Partial<Record<string, T>> | undefined): T {
      return translated?.[language.code] ?? dutch
    }
    questions.value = makeQuestions({
      kinds: props.plan.kinds,
      count: QUESTIONS_PER_ROUND,
      pools: {
        words: words.map(entry => ({ ...entry, nl: inLanguage([entry.nl], entry.tr)[0]! })),
        sentences: pool.map(sentence => ({ lhx: sentence.lhx, nl: inLanguage(sentence.nl, sentence.tr) })),
      },
      grammar,
      random: Math.random,
    })
    position.value = 0
    right.value = 0
    given.value = undefined
    typed.value = ''
    await nextTick()
    field.value?.focus()
  }
  catch {
    failed.value = true
  }
  finally {
    loading.value = false
  }
}

async function answer(value: string) {
  if (given.value !== undefined || !question.value || value.trim() === '') return
  given.value = value
  if (isRight(value, question.value.answer)) right.value++
  await nextTick()
  onwards.value?.$el.focus()
}

async function next() {
  position.value++
  given.value = undefined
  typed.value = ''
  await nextTick()
  field.value?.focus()
}

/** Puts a letter that is hard to find on a keyboard where the cursor is. */
function insert(letter: string) {
  const input = field.value
  const at = input?.selectionStart ?? typed.value.length
  typed.value = typed.value.slice(0, at) + letter + typed.value.slice(input?.selectionEnd ?? at)
  nextTick(() => {
    input?.focus()
    input?.setSelectionRange(at + letter.length, at + letter.length)
  })
}

/** The line that says what to do. */
const instruction = computed(() => {
  const prompt = question.value?.prompt
  if (!prompt) return ''
  switch (prompt.type) {
    case 'present': return t('exercises.ask.present', { person: t(`grammar.person.${prompt.person}`) })
    case 'tense': return t('exercises.ask.tense', { tense: t(`grammar.tense.${prompt.tense}`) })
    case 'mood': return t('exercises.ask.mood', { mood: t(`grammar.mood.${prompt.mood}`) })
    default: return t(`exercises.ask.${prompt.type}`)
  }
})
</script>

<template>
  <section
    class="mt-12 border-t-4 border-inverted bg-elevated px-5 py-5 print:hidden"
    aria-labelledby="exercises-title"
  >
    <h2
      id="exercises-title"
      class="text-2xl"
    >
      {{ t('exercises.title') }}
    </h2>

    <template v-if="!started">
      <p class="mt-2 text-toned">
        {{ t('exercises.intro', { count: QUESTIONS_PER_ROUND }) }}
      </p>
      <UButton
        class="mt-4"
        :loading="loading"
        :label="t('exercises.start')"
        @click="start"
      />
      <p
        v-if="failed"
        class="mt-3 text-error"
        role="alert"
      >
        {{ t('exercises.failed') }}
      </p>
    </template>

    <template v-else-if="finished">
      <p
        class="mt-3 text-lg"
        role="status"
      >
        {{ t('exercises.score', { right, total: questions.length }) }}
      </p>
      <UButton
        class="mt-4"
        :loading="loading"
        :label="t('exercises.again')"
        @click="start"
      />
    </template>

    <div
      v-else-if="question"
      class="mt-3"
      data-testid="question"
    >
      <p class="label-caps text-muted">
        {{ t('exercises.position', { position: position + 1, total: questions.length }) }}
      </p>
      <p class="mt-3 text-toned">
        {{ instruction }}
      </p>

      <!-- What the question is about. -->
      <p class="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-2xl">
        <template v-if="question.prompt.type === 'present' || question.prompt.type === 'tense' || question.prompt.type === 'mood'">
          <LhxText>{{ question.prompt.verb }}</LhxText>
          <span
            class="text-base text-muted"
            :lang="meaningLang"
          >{{ question.prompt.meaning }}</span>
        </template>
        <template v-else-if="question.prompt.type === 'noun'">
          <LhxText>{{ question.prompt.stem }}</LhxText>
          <span
            class="text-base text-muted"
            :lang="meaningLang"
          >{{ question.prompt.meaning }}</span>
        </template>
        <span
          v-else-if="question.prompt.type === 'number'"
          class="font-serif font-bold"
        >{{ question.prompt.value }}</span>
        <LhxText v-else-if="question.prompt.type === 'digits'">
          {{ question.prompt.words }}
        </LhxText>
        <LhxText v-else-if="question.prompt.type === 'meaning'">
          {{ question.prompt.lhx }}
        </LhxText>
        <span
          v-else
          class="font-serif font-bold text-highlighted"
          :lang="meaningLang"
        >{{ question.prompt.nl }}</span>
      </p>

      <!-- What to glue to a noun. -->
      <ul
        v-if="question.prompt.type === 'noun'"
        class="mt-2 flex flex-wrap gap-2 text-sm"
      >
        <li
          v-if="question.prompt.plural"
          class="border border-accented px-2 py-0.5"
        >
          {{ t('grammar.role.plural') }}
        </li>
        <li
          v-if="question.prompt.article"
          class="border border-accented px-2 py-0.5"
        >
          {{ t('grammar.role.article') }}: {{ t(`grammar.article.${question.prompt.article}`) }}
        </li>
        <li
          v-if="question.prompt.postposition"
          class="border border-accented px-2 py-0.5"
        >
          {{ t('grammar.role.postposition') }}: <span :lang="postpositions[question.prompt.postposition.lhx]?.lang ?? dutch">{{ postpositions[question.prompt.postposition.lhx]?.value ?? question.prompt.postposition.nl }}</span>
        </li>
      </ul>

      <!-- A question with choices. -->
      <ul
        v-if="question.choices"
        class="mt-4 grid gap-2 sm:grid-cols-2"
      >
        <li
          v-for="choice in question.choices"
          :key="choice"
        >
          <button
            type="button"
            class="w-full border px-3 py-2 text-left text-lg focus-visible:outline-2 focus-visible:outline-primary"
            :class="given === undefined
              ? 'border-accented bg-default hover:bg-accented'
              : choice === question.answer
                ? 'border-moss-600 bg-moss-500/15'
                : choice === given ? 'border-ember-600 bg-ember-500/10' : 'border-default bg-default opacity-70'"
            :disabled="given !== undefined"
            :aria-pressed="choice === given"
            @click="answer(choice)"
          >
            <LhxText v-if="question.answerLang === 'lhx'">
              {{ choice }}
            </LhxText>
            <span
              v-else
              :lang="meaningLang"
            >{{ choice }}</span>
          </button>
        </li>
      </ul>

      <!-- A question to answer by typing. -->
      <form
        v-else
        class="mt-4 flex flex-wrap gap-2"
        @submit.prevent="answer(typed)"
      >
        <input
          ref="field"
          v-model="typed"
          class="min-w-0 flex-1 border border-accented bg-default px-3 py-2 text-lg focus-visible:outline-2 focus-visible:outline-primary"
          type="text"
          :inputmode="question.answerLang === 'digits' ? 'numeric' : 'text'"
          :lang="question.answerLang === 'lhx' ? LHX_LANG : undefined"
          autocomplete="off"
          autocapitalize="off"
          autocorrect="off"
          spellcheck="false"
          :readonly="given !== undefined"
          :aria-label="t('exercises.answer')"
        >
        <UButton
          v-if="question.answerLang === 'lhx' && given === undefined"
          type="button"
          color="neutral"
          variant="outline"
          :aria-label="t('exercises.insert', { letter: 'ø' })"
          @click="insert('ø')"
        >
          <LhxText>ø</LhxText>
        </UButton>
        <UButton
          v-if="given === undefined"
          type="submit"
          :label="t('exercises.check')"
        />
      </form>

      <!-- What came of it. -->
      <div
        class="mt-4"
        role="status"
      >
        <template v-if="given !== undefined">
          <p
            v-if="wasRight"
            class="flex items-center gap-2 font-medium text-success"
          >
            <UIcon
              name="i-lucide-check"
              class="size-5"
            />
            {{ t('exercises.right') }}
          </p>
          <template v-else>
            <p class="text-toned">
              {{ question.kind === 'sentence' ? t('exercises.manualSays') : t('exercises.wrong') }}
            </p>
            <p class="text-xl">
              <LhxText v-if="question.answerLang === 'lhx'">
                {{ question.answer }}
              </LhxText>
              <span
                v-else
                class="font-serif font-bold text-highlighted"
                :lang="question.answerLang === 'nl' ? meaningLang : undefined"
              >{{ question.answer }}</span>
            </p>
            <p
              v-if="question.kind === 'sentence'"
              class="mt-1 text-sm text-muted"
            >
              {{ t('exercises.otherWays') }}
            </p>
          </template>
        </template>
      </div>

      <UButton
        v-if="given !== undefined"
        ref="onwards"
        class="mt-4"
        trailing-icon="i-lucide-arrow-right"
        :label="position + 1 < questions.length ? t('exercises.next') : t('exercises.finish')"
        @click="next"
      />
    </div>
  </section>
</template>
