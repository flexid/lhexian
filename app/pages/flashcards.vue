<script setup lang="ts">
import phrasebook from '#build/language/phrasebook.mjs'
import { dayNumber, deckSummary, planSession, review, steadyOrder } from '#shared/flashcards/leitner'
import type { DeckState } from '#shared/flashcards/leitner'

/**
 * Flashcards with simple spaced repetition for the core words, the words from nearby and the phrasebook.
 * Which card sits in which box is kept in the browser of the visitor, and nowhere else.
 */
const DECKS = ['core', 'regional', 'phrasebook'] as const
type Deck = typeof DECKS[number]

interface Card {
  id: string
  lhx: string
  /** In the language of the visitor, or else in the language given. */
  meaning: string
  meaningLang: string | undefined
  /** How it sounds, spelled the Dutch way. */
  pron: string
}

/** A session stays short: a few new cards on top of what is due. */
const SESSION = { newCards: 10, size: 20 }

const { t } = useI18n()
const localePath = useLocalePath()
const lexicon = useLexicon()
const grammar = useGrammar()
const meanings = useMeanings()
const { state: boxes, ready } = useLocalStore<Partial<Record<Deck, DeckState>>>('flashcards', () => ({}))
const deck = useQueryField('deck', 'core')

const cards = ref<Record<Deck, Card[]>>({ core: [], regional: [], phrasebook: [] })
const loaded = ref(false)
const failed = ref(false)
const meaningFirst = ref(false)

/** The cards still to show in this session, the current one in front. */
const queue = ref<string[]>([])
const running = ref(false)
const turned = ref(false)
const finished = ref(false)

const turnButton = useTemplateRef<{ $el: HTMLElement }>('turnButton')
const knownButton = useTemplateRef<{ $el: HTMLElement }>('knownButton')

const current = computed<Deck>(() => (DECKS as readonly string[]).includes(deck.value) ? deck.value as Deck : 'core')
const today = () => dayNumber(new Date())
const idsOf = (name: Deck) => cards.value[name].map(card => card.id)
const summaryOf = (name: Deck) => deckSummary(idsOf(name), boxes.value[name] ?? {}, today())
const planned = computed(() => planSession(idsOf(current.value), boxes.value[current.value] ?? {}, today(), SESSION))
const card = computed(() => cards.value[current.value].find(candidate => candidate.id === queue.value[0]))
const usable = computed(() => loaded.value && ready.value)

onMounted(async () => {
  try {
    const featured = await lexicon.featured()
    const words = (source: 'core' | 'regional'): Card[] => {
      const byId = new Map(featured
        .filter(entry => entry.source === source && !entry.lhx.startsWith('-'))
        .map((entry) => {
          const { value, lang } = meanings.word(entry)
          const id = `${entry.lhx}|${entry.nl}`
          return [id, { id, lhx: entry.lhx, meaning: value.join(', '), meaningLang: lang, pron: grammar.respell(entry.lhx) }]
        }))
      return steadyOrder([...byId.keys()]).map(id => byId.get(id)!)
    }
    cards.value = {
      core: words('core'),
      regional: words('regional'),
      // The phrasebook keeps its own order: it starts with a greeting, as one should.
      phrasebook: phrasebook.flatMap(group => group.phrases).map((phrase) => {
        const { value, lang } = meanings.phrase(phrase.nl, phrase.tr)
        return { id: phrase.lhx, lhx: phrase.lhx, meaning: value, meaningLang: lang, pron: phrase.pron }
      }),
    }
    loaded.value = true
  }
  catch {
    failed.value = true
  }
})

// Another deck: whatever session was running is over.
watch(current, () => {
  running.value = false
  finished.value = false
  queue.value = []
})

async function start() {
  queue.value = planned.value
  running.value = queue.value.length > 0
  finished.value = false
  turned.value = false
  await nextTick()
  turnButton.value?.$el.focus()
}

async function turn() {
  turned.value = true
  await nextTick()
  knownButton.value?.$el.focus()
}

async function answer(known: boolean) {
  const id = queue.value[0]
  if (id === undefined) return
  boxes.value = { ...boxes.value, [current.value]: review(boxes.value[current.value] ?? {}, id, known, today()) }
  // A card that was not known comes back at the end of the session.
  queue.value = known ? queue.value.slice(1) : [...queue.value.slice(1), id]
  turned.value = false
  if (queue.value.length === 0) {
    running.value = false
    finished.value = true
    return
  }
  await nextTick()
  turnButton.value?.$el.focus()
}

function reset() {
  if (!window.confirm(t('flashcards.resetConfirm'))) return
  boxes.value = Object.fromEntries(Object.entries(boxes.value).filter(([name]) => name !== current.value))
  running.value = false
  finished.value = false
  queue.value = []
}

usePageHead(() => t('flashcards.title'), () => t('flashcards.description'))
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <UBreadcrumb :items="[{ label: t('nav.learn'), to: localePath('/learn') }, { label: t('flashcards.title') }]" />
    <p class="label-caps mt-6 text-secondary">
      {{ t('flashcards.kicker') }}
    </p>
    <h1 class="mt-2 text-4xl sm:text-5xl">
      {{ t('flashcards.title') }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t('flashcards.lead') }}
    </p>

    <ul
      class="mt-8 grid gap-3 sm:grid-cols-3"
      :aria-label="t('flashcards.decks')"
    >
      <li
        v-for="name in DECKS"
        :key="name"
      >
        <button
          type="button"
          class="flex h-full w-full flex-col border-t-4 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-primary"
          :class="name === current ? 'border-gold-500 bg-accented' : 'border-inverted bg-elevated hover:bg-accented'"
          :aria-pressed="name === current"
          @click="deck = name"
        >
          <span class="font-serif text-xl font-bold text-highlighted">{{ t(`flashcards.deck.${name}`) }}</span>
          <span
            v-if="usable"
            class="mt-1 text-sm text-toned"
            :data-testid="`summary-${name}`"
          >{{ t('flashcards.summary', { ...summaryOf(name) }) }}</span>
        </button>
      </li>
    </ul>

    <UCheckbox
      v-model="meaningFirst"
      class="mt-6"
      :label="t('flashcards.direction')"
    />

    <section
      class="mt-6 border-t-4 border-inverted bg-elevated px-5 py-6"
      :aria-label="t(`flashcards.deck.${current}`)"
    >
      <p
        v-if="failed"
        role="alert"
        class="text-error"
      >
        {{ t('flashcards.failed') }}
      </p>
      <p
        v-else-if="!usable"
        class="text-muted"
      >
        {{ t('flashcards.loading') }}
      </p>

      <!-- A card. -->
      <div
        v-else-if="running && card"
        data-testid="card"
      >
        <p class="label-caps text-muted">
          {{ t('flashcards.left', { count: queue.length }) }}
        </p>
        <div class="mt-4 flex min-h-40 flex-col items-center justify-center gap-2 border border-accented bg-default px-4 py-8 text-center">
          <template v-if="!meaningFirst || turned">
            <LhxText class="text-4xl">
              {{ card.lhx }}
            </LhxText>
            <span class="italic text-muted">{{ card.pron }}</span>
          </template>
          <span
            v-if="meaningFirst || turned"
            class="text-xl text-highlighted"
            :class="meaningFirst && !turned ? 'font-serif text-3xl font-bold' : ''"
            :lang="card.meaningLang"
            data-testid="meaning"
          >{{ card.meaning }}</span>
        </div>
        <div class="mt-4 flex flex-wrap gap-3">
          <UButton
            v-if="!turned"
            ref="turnButton"
            icon="i-lucide-rotate-cw"
            :label="t('flashcards.turn')"
            @click="turn"
          />
          <template v-else>
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-x"
              :label="t('flashcards.again')"
              @click="answer(false)"
            />
            <UButton
              ref="knownButton"
              color="success"
              icon="i-lucide-check"
              :label="t('flashcards.known')"
              @click="answer(true)"
            />
          </template>
        </div>
      </div>

      <!-- Between sessions. -->
      <div
        v-else
        role="status"
      >
        <p
          v-if="finished"
          class="text-lg"
        >
          {{ t('flashcards.done') }}
        </p>
        <p
          v-if="planned.length === 0"
          class="mt-1 text-toned"
        >
          {{ t('flashcards.nothing') }}
        </p>
        <UButton
          v-else
          class="mt-3"
          :label="finished ? t('flashcards.another') : t('flashcards.start', { count: planned.length })"
          @click="start"
        />
      </div>
    </section>

    <UButton
      v-if="usable && Object.keys(boxes[current] ?? {}).length > 0"
      class="mt-6"
      color="neutral"
      variant="link"
      icon="i-lucide-trash-2"
      :label="t('flashcards.reset')"
      @click="reset"
    />
  </UContainer>
</template>
