<script setup lang="ts">
import { ARTICLES, PERSONS } from '#lhx'
import { issueFormUrl } from '#shared/contribute/forms'
import { LOOKUP_LANGUAGES } from '#shared/lexicon/types'
import type { LexiconEntry, Source } from '#shared/lexicon/types'

/**
 * The page of one word: the Lhexian word, what it means, how it is built, the words built with it,
 * and a way to improve it.
 */
const { t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const { languageName, sortByName } = useLanguageNames()
const { repoUrl } = useRuntimeConfig().public
const lexicon = useLexicon()
const grammar = useGrammar()

const headword = computed(() => String(route.params.nl))

/** How many of the words built with this word are shown before the visitor asks for more. */
const USES_SHOWN = 24

const { data, status } = await useAsyncData(
  () => `word-${headword.value}`,
  async () => {
    const entry = await lexicon.entry(headword.value)
    if (!entry) return null
    const [uses, sameForm] = await Promise.all([lexicon.uses(entry.nl), lexicon.headwordsOf(entry.lhx)])
    return {
      entry,
      uses,
      // Other headwords that share the Lhexian word.
      sameForm: sameForm.filter(other => other.nl !== entry.nl),
    }
  },
  { watch: [headword] },
)

const entry = computed<LexiconEntry | undefined>(() => data.value?.entry)
const showAllUses = ref(false)
const shownUses = computed(() => (showAllUses.value ? data.value?.uses.words : data.value?.uses.words.slice(0, USES_SHOWN)) ?? [])

/** Lookup words per language, in alphabetical order of the language names. */
const translations = computed(() =>
  sortByName(LOOKUP_LANGUAGES)
    .map(code => ({ code, words: entry.value?.tr?.[code] ?? [] }))
    .filter(item => item.words.length > 0),
)

/** How the word sounds, worked out from the rules. */
const spoken = computed(() => {
  if (!entry.value) return undefined
  return { respelling: grammar.respell(entry.value.lhx), ipa: grammar.ipa(entry.value.lhx) }
})

/** Forms are listed for a single word; an expression of several words has none of its own. */
const isSingleWord = computed(() => /^\p{L}+$/u.test(entry.value?.lhx ?? ''))
const nounForms = computed(() => (entry.value?.pos === 'noun' && isSingleWord.value ? grammar.nounForms(entry.value.lhx) : undefined))
const conjugation = computed(() => (entry.value?.pos === 'verb' && isSingleWord.value ? grammar.conjugate(entry.value.lhx) : undefined))

/** The file a contributor edits to change this word. */
const SOURCE_FILES: Record<Source, string> = {
  core: 'language/lexicon/core.yaml',
  regional: 'language/lexicon/regional.yaml',
  slang: 'language/lexicon/slang.yaml',
  override: 'language/lexicon/overrides.yaml',
  generated: 'language/lexicon/overrides.yaml',
}

/** "Improve this word": the form with the word filled in, and the file to edit on GitHub for who knows git. */
const improve = computed(() => {
  if (!entry.value) return undefined
  const file = SOURCE_FILES[entry.value.source]
  return {
    file,
    formUrl: issueFormUrl(repoUrl, 'improvement', {
      title: `Improve: ${entry.value.nl} (${entry.value.lhx})`,
      headword: entry.value.nl,
      lhx: entry.value.lhx,
    }),
    editUrl: `${repoUrl}/edit/main/${file}`,
  }
})

/** The form that proposes a word, with the word that was not found filled in. */
const proposeUrl = computed(() => issueFormUrl(repoUrl, 'newWord', { title: `New word: ${headword.value}`, headword: headword.value }))

usePageHead(
  () => (entry.value ? `${entry.value.lhx} · ${entry.value.nl}` : headword.value),
  () => (entry.value ? t('word.description', { lhx: entry.value.lhx, nl: entry.value.nl }) : t('word.notFoundTitle', { word: headword.value })),
)
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <UBreadcrumb
      :items="[{ label: t('dictionary.title'), to: localePath('/dictionary') }, { label: headword }]"
    />

    <div
      v-if="status === 'pending'"
      class="mt-8 space-y-4"
      aria-busy="true"
    >
      <USkeleton class="h-16 w-2/3" />
      <USkeleton class="h-6 w-1/3" />
      <USkeleton class="h-32 w-full" />
      <p class="sr-only">
        {{ t('search.searching') }}
      </p>
    </div>

    <template v-else-if="entry && data">
      <header class="mt-6 border-t-4 border-inverted bg-elevated px-6 py-6">
        <p class="label-caps text-secondary">
          {{ t(`pos.${entry.pos}`) }} · {{ t(`kind.${entry.kind}`) }}
        </p>
        <h1 class="mt-2 text-5xl sm:text-6xl">
          <LhxText class="font-bold">
            {{ entry.lhx }}
          </LhxText>
        </h1>
        <p class="mt-3 text-xl">
          <span class="text-muted">{{ t('word.headword') }}</span>
          <span
            lang="nl"
            class="ms-2 font-semibold text-highlighted"
          >{{ entry.nl }}</span>
        </p>
        <p
          v-if="spoken"
          class="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1"
        >
          <span class="text-muted">{{ t('word.pronunciation') }}</span>
          <span
            lang="nl"
            class="font-semibold text-highlighted"
          >{{ spoken.respelling }}</span>
          <span class="text-toned">/{{ spoken.ipa }}/</span>
          <ListenButton
            v-if="entry.audio"
            :file="entry.audio"
            :text="entry.lhx"
            class="self-center"
          />
          <NuxtLink
            :to="{ path: localePath('/tools/pronunciation'), query: { text: entry.lhx } }"
            class="text-sm underline decoration-primary underline-offset-4"
          >{{ t('word.pronunciationHow') }}</NuxtLink>
        </p>
        <p
          v-if="entry.lhx.startsWith('-')"
          class="mt-3 text-toned"
        >
          {{ t('word.postposition') }}
        </p>
        <p
          v-if="entry.note"
          class="mt-3 text-toned"
          lang="nl"
        >
          {{ entry.note }}
        </p>
        <p
          v-if="entry.source === 'regional'"
          class="mt-3 text-toned"
        >
          {{ t('word.regional') }}<template v-if="entry.group">
            · {{ t(`regionalGroup.${entry.group}`) }}
          </template>
        </p>
      </header>

      <section
        v-if="entry.gloss"
        class="mt-8"
        aria-labelledby="meaning-title"
      >
        <h2
          id="meaning-title"
          class="text-2xl"
        >
          {{ t('word.meaning') }}
        </h2>
        <p
          class="mt-2 text-lg"
          lang="nl"
        >
          {{ entry.gloss }}
        </p>
        <p class="mt-1 text-sm text-muted">
          {{ t('word.glossCredit') }}
        </p>
      </section>

      <section
        v-if="translations.length > 0"
        class="mt-8"
        aria-labelledby="translations-title"
      >
        <h2
          id="translations-title"
          class="text-2xl"
        >
          {{ t('word.translations') }}
        </h2>
        <dl class="mt-2">
          <div
            v-for="item in translations"
            :key="item.code"
            class="flex gap-4 border-b border-default py-2"
          >
            <dt class="w-32 shrink-0 text-muted">
              {{ languageName(item.code) }}
            </dt>
            <dd :lang="item.code">
              {{ item.words.join(', ') }}
            </dd>
          </div>
        </dl>
        <p class="mt-2 text-sm text-muted">
          {{ t('word.translationsNote') }}
        </p>
      </section>

      <section
        v-if="nounForms"
        class="mt-8"
        aria-labelledby="forms-title"
      >
        <h2
          id="forms-title"
          class="text-2xl"
        >
          {{ t('word.forms') }}
        </h2>
        <table class="mt-2 w-full text-left">
          <thead>
            <tr class="border-b border-inverted">
              <td />
              <th
                scope="col"
                class="label-caps py-2 text-muted"
              >
                {{ t('grammar.singular') }}
              </th>
              <th
                scope="col"
                class="label-caps py-2 text-muted"
              >
                {{ t('grammar.role.plural') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr class="border-b border-default">
              <th
                scope="row"
                class="py-2 pe-4 font-normal text-muted"
              >
                {{ t('grammar.article.indefinite') }}
              </th>
              <td><LhxText>{{ nounForms.indefinite }}</LhxText></td>
              <td><LhxText>{{ nounForms.plural }}</LhxText></td>
            </tr>
            <tr
              v-for="article in ARTICLES"
              :key="article"
              class="border-b border-default"
            >
              <th
                scope="row"
                class="py-2 pe-4 font-normal text-muted"
              >
                {{ t(`grammar.article.${article}`) }}
              </th>
              <td><LhxText>{{ nounForms.definite[article] }}</LhxText></td>
              <td><LhxText>{{ nounForms.pluralDefinite[article] }}</LhxText></td>
            </tr>
          </tbody>
        </table>
        <UButton
          class="mt-3"
          color="neutral"
          variant="outline"
          icon="i-lucide-link"
          :to="{ path: localePath('/tools/noun-builder'), query: { word: entry.lhx } }"
          :label="t('word.formsNounMore')"
        />
      </section>

      <section
        v-if="conjugation"
        class="mt-8"
        aria-labelledby="forms-title"
      >
        <h2
          id="forms-title"
          class="text-2xl"
        >
          {{ t('word.forms') }}
        </h2>
        <p class="mt-1 text-sm text-muted">
          {{ t(`grammar.class.${conjugation.class}`) }}
        </p>
        <table class="mt-2 w-full text-left">
          <tbody>
            <tr
              v-for="person in PERSONS"
              :key="person"
              class="border-b border-default"
            >
              <th
                scope="row"
                class="w-1/2 py-2 pe-4 font-normal text-muted"
              >
                {{ t(`grammar.person.${person}`) }}
              </th>
              <td><LhxText>{{ conjugation.present[person] }}</LhxText></td>
            </tr>
            <tr class="border-b border-default">
              <th
                scope="row"
                class="py-2 pe-4 font-normal text-muted"
              >
                {{ t('grammar.tense.past') }}
              </th>
              <td><LhxText>{{ conjugation.past }}</LhxText></td>
            </tr>
            <tr class="border-b border-default">
              <th
                scope="row"
                class="py-2 pe-4 font-normal text-muted"
              >
                {{ t('grammar.tense.perfect') }}
              </th>
              <td><LhxText>{{ conjugation.perfect }}</LhxText></td>
            </tr>
          </tbody>
        </table>
        <UButton
          class="mt-3"
          color="neutral"
          variant="outline"
          icon="i-lucide-table"
          :to="{ path: localePath('/tools/conjugator'), query: { verb: entry.lhx } }"
          :label="t('word.formsVerbMore')"
        />
      </section>

      <section
        v-if="entry.parts?.length || entry.corners || entry.accent"
        class="mt-8"
        aria-labelledby="structure-title"
      >
        <h2
          id="structure-title"
          class="text-2xl"
        >
          {{ t('word.structure') }}
        </h2>

        <p
          v-if="entry.parts?.length"
          class="mt-2 flex flex-wrap items-center gap-2 text-lg"
        >
          <template
            v-for="(part, index) in entry.parts"
            :key="part"
          >
            <span
              v-if="index > 0"
              class="font-serif font-bold text-muted"
              aria-hidden="true"
            >+</span>
            <span
              v-if="part.startsWith('-') || part.endsWith('-')"
              lang="nl"
              class="border border-default px-2 py-1"
            >{{ part }}</span>
            <NuxtLink
              v-else
              :to="localePath(wordPath(part))"
              lang="nl"
              class="border border-accented px-2 py-1 underline decoration-primary underline-offset-4 hover:bg-elevated"
            >{{ part }}</NuxtLink>
          </template>
        </p>

        <p
          v-if="entry.corners && entry.corners[0] === entry.corners[1]"
          class="mt-2 flex flex-wrap items-center gap-2"
        >
          <span>{{ t('word.braidWhole') }}</span>
          <CornerBadge :corner="entry.corners[0]" />
        </p>

        <p
          v-else-if="entry.corners"
          class="mt-2 flex flex-wrap items-center gap-2"
        >
          <span>{{ t('word.braidStart') }}</span>
          <CornerBadge :corner="entry.corners[0]" />
          <span>{{ t('word.braidEnd') }}</span>
          <CornerBadge :corner="entry.corners[1]" />
        </p>

        <p
          v-if="entry.accent"
          class="mt-2 flex flex-wrap items-center gap-2"
        >
          <span>{{ t('word.accent') }}</span>
          <CornerBadge :corner="entry.accent" />
        </p>
      </section>

      <section
        v-if="data.sameForm.length > 0"
        class="mt-8"
        aria-labelledby="same-form-title"
      >
        <h2
          id="same-form-title"
          class="text-2xl"
        >
          {{ t('word.sameForm') }}
        </h2>
        <ul class="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          <li
            v-for="other in data.sameForm"
            :key="other.nl"
          >
            <NuxtLink
              :to="localePath(wordPath(other.nl))"
              lang="nl"
              class="underline decoration-primary underline-offset-4"
            >{{ other.nl }}</NuxtLink>
          </li>
        </ul>
      </section>

      <section
        v-if="data.uses.total > 0"
        class="mt-8"
        aria-labelledby="uses-title"
      >
        <h2
          id="uses-title"
          class="text-2xl"
        >
          {{ t('word.uses', { count: data.uses.total }) }}
        </h2>
        <ul class="mt-2 grid gap-x-6 sm:grid-cols-2">
          <li
            v-for="word in shownUses"
            :key="word.nl"
            class="border-b border-default"
          >
            <NuxtLink
              :to="localePath(wordPath(word.nl))"
              class="flex items-baseline justify-between gap-3 py-1.5 hover:bg-elevated"
            >
              <span lang="nl">{{ word.nl }}</span>
              <LhxText>{{ word.lhx }}</LhxText>
            </NuxtLink>
          </li>
        </ul>
        <UButton
          v-if="!showAllUses && data.uses.words.length > USES_SHOWN"
          class="mt-3"
          color="neutral"
          variant="outline"
          :label="t('word.showMore', { count: data.uses.words.length - USES_SHOWN })"
          @click="showAllUses = true"
        />
        <p
          v-if="showAllUses && data.uses.total > data.uses.words.length"
          class="mt-3 text-sm text-muted"
        >
          {{ t('word.usesCapped', { shown: data.uses.words.length, count: data.uses.total }) }}
        </p>
      </section>

      <section
        v-if="improve"
        class="mt-12 border-l-4 border-gold-500 bg-elevated px-6 py-5"
        aria-labelledby="improve-title"
      >
        <h2
          id="improve-title"
          class="text-2xl"
        >
          {{ t('word.improveTitle') }}
        </h2>
        <p class="mt-2 text-toned">
          {{ t('word.improveText', { file: improve.file }) }}
          <ULink
            :to="{ path: localePath('/contribute'), hash: '#guidelines' }"
            class="font-medium text-highlighted underline"
          >
            {{ t('word.improveGuidelines') }}
          </ULink>
        </p>
        <div class="mt-4 flex flex-wrap gap-3">
          <UButton
            :to="improve.formUrl"
            target="_blank"
            icon="i-lucide-message-square"
            :label="t('word.improveForm')"
          />
          <UButton
            :to="improve.editUrl"
            target="_blank"
            color="neutral"
            variant="outline"
            icon="i-lucide-pencil"
            :label="t('word.improveEdit')"
          />
        </div>
      </section>
    </template>

    <div
      v-else
      class="mt-8 border-l-4 border-gold-500 bg-elevated px-6 py-5"
    >
      <h1 class="text-3xl">
        {{ t('word.notFoundTitle', { word: headword }) }}
      </h1>
      <p class="mt-2 text-toned">
        {{ t('word.notFoundText') }}
      </p>
      <div class="mt-4 flex flex-wrap gap-3">
        <UButton
          :to="{ path: localePath('/dictionary'), query: { q: headword } }"
          icon="i-lucide-search"
          :label="t('word.notFoundSearch', { word: headword })"
        />
        <UButton
          :to="proposeUrl"
          target="_blank"
          color="neutral"
          variant="outline"
          icon="i-lucide-plus"
          :label="t('search.propose')"
        />
      </div>
    </div>
  </UContainer>
</template>
