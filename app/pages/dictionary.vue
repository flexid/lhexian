<script setup lang="ts">
import { issueFormUrl } from '#shared/contribute/forms'
import { SEARCH_LANGUAGES } from '#shared/lexicon/types'
import type { LookupLanguage, SearchLanguage } from '#shared/lexicon/types'

/**
 * The dictionary: one search field for Lhexian and the visitor's language, and an honest account of how many
 * headwords each language covers.
 */
const { t, n } = useI18n()
const route = useRoute()
const router = useRouter()
const { languageName, sortByName } = useLanguageNames()
const lexicon = useLexicon()
const { repoUrl } = useRuntimeConfig().public

const defaultLanguage = useDefaultSearchLanguage()

/** The query and the search language live in the URL, so a search can be shared and survives a reload. */
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const language = ref<SearchLanguage>(
  (SEARCH_LANGUAGES as readonly string[]).includes(String(route.query.in)) ? route.query.in as SearchLanguage : defaultLanguage.value,
)

const { hits, forms, pending, failed } = useLexiconSearch(query, language)

watch([query, language], () => {
  const next: Record<string, string> = {}
  if (query.value.trim() !== '') next.q = query.value.trim()
  if (language.value !== defaultLanguage.value) next.in = language.value
  router.replace({ query: next })
})

// A search started elsewhere (the header palette, the home page) arrives through the URL.
watch(() => route.query.q, (value) => {
  const text = typeof value === 'string' ? value : ''
  if (text !== query.value.trim()) query.value = text
})

/** Languages in alphabetical order of their names in the interface language. */
const sortedLanguages = computed(() => sortByName(SEARCH_LANGUAGES))
const languageItems = computed(() => sortedLanguages.value.map(code => ({ value: code, label: languageName(code) })))

/** Statistics are loaded in the browser only, with the first search or when the page has settled. */
const { data: stats } = useLazyAsyncData('lexicon-stats', async () => (await lexicon.index()).stats, { server: false })

const coverage = computed(() => {
  if (!stats.value) return undefined
  const total = stats.value.entries
  const covered = language.value === 'nl' ? total : stats.value.covered[language.value as LookupLanguage]
  return { total, covered, share: covered / total }
})

const hasQuery = computed(() => query.value.trim() !== '')

/** The form that proposes a word, opened when a search finds nothing. A Dutch query is filled in as the headword. */
const proposeUrl = computed(() => issueFormUrl(repoUrl, 'newWord', language.value === 'nl'
  ? { title: `New word: ${query.value.trim()}`, headword: query.value.trim() }
  : { title: `New word: ${query.value.trim()}`, meaning: query.value.trim() }))

useHead({ title: () => t('dictionary.title') })
useSeoMeta({ description: () => t('dictionary.description') })
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <p class="label-caps text-secondary">
      {{ t('dictionary.kicker') }}
    </p>
    <h1 class="mt-2 text-4xl sm:text-5xl">
      {{ t('dictionary.title') }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t('dictionary.lead') }}
    </p>

    <form
      role="search"
      class="mt-8 flex flex-col gap-3 sm:flex-row"
      @submit.prevent
    >
      <UInput
        v-model="query"
        size="xl"
        class="flex-1"
        icon="i-lucide-search"
        type="search"
        autofocus
        :loading="pending"
        :placeholder="t('search.placeholder')"
        :aria-label="t('search.title')"
      />
      <USelect
        v-model="language"
        size="xl"
        class="sm:w-52"
        :items="languageItems"
        :aria-label="t('dictionary.searchLanguage')"
      />
    </form>

    <p
      v-if="coverage"
      class="mt-3 text-sm text-muted"
    >
      <template v-if="language === 'nl'">
        {{ t('dictionary.coverageAll', { language: languageName(language), count: n(coverage.total) }) }}
      </template>
      <template v-else>
        {{ t('dictionary.coveragePart', { language: languageName(language), count: n(coverage.covered), total: n(coverage.total), share: n(coverage.share, { style: 'percent' }) }) }}
        <UButton
          variant="link"
          class="p-0"
          :label="t('dictionary.searchDutchInstead')"
          @click="language = 'nl'"
        />
      </template>
    </p>

    <section
      class="mt-8"
      :aria-label="t('search.results')"
    >
      <!-- Announces the outcome of a search to screen readers. -->
      <p
        class="sr-only"
        role="status"
      >
        <template v-if="hasQuery && !pending">
          {{ t('search.count', hits.length + forms.length) }}
        </template>
      </p>

      <UAlert
        v-if="failed"
        color="error"
        variant="subtle"
        icon="i-lucide-wifi-off"
        :title="t('search.failed')"
      />

      <template v-else-if="hits.length > 0 || forms.length > 0">
        <!-- An inflected form leads to its base word before anything else. -->
        <ul
          v-if="forms.length > 0"
          class="mb-4 space-y-3"
        >
          <li
            v-for="reading in forms"
            :key="`${reading.lemma}|${reading.analysis?.parts.length}`"
          >
            <FormOfResult
              :form="query.trim()"
              :reading="reading"
            />
          </li>
        </ul>
        <ul>
          <li
            v-for="hit in hits"
            :key="`${hit.nl}|${hit.lhx}`"
          >
            <WordResult :hit="hit" />
          </li>
        </ul>
      </template>

      <div
        v-else-if="hasQuery && !pending"
        class="border-l-4 border-gold-500 bg-elevated px-5 py-4"
      >
        <p class="font-semibold text-highlighted">
          {{ t('search.nothing', { query: query.trim() }) }}
        </p>
        <p class="mt-1 text-toned">
          {{ t('dictionary.missingWord') }}
        </p>
        <UButton
          class="mt-3"
          :to="proposeUrl"
          target="_blank"
          color="neutral"
          variant="outline"
          icon="i-lucide-plus"
          :label="t('search.propose')"
        />
      </div>

      <div
        v-else-if="!hasQuery"
        class="text-toned"
      >
        <p>{{ t('dictionary.tryThese') }}</p>
        <ul class="mt-3 flex flex-wrap gap-2">
          <li
            v-for="example in ['pjør', 'badjor', 'drikkamos', 'kwek']"
            :key="example"
          >
            <UButton
              color="neutral"
              variant="outline"
              @click="query = example"
            >
              <LhxText>{{ example }}</LhxText>
            </UButton>
          </li>
        </ul>
      </div>
    </section>

    <section
      v-if="stats"
      class="mt-14 border-t-2 border-inverted pt-6"
      aria-labelledby="coverage-title"
    >
      <h2
        id="coverage-title"
        class="text-2xl"
      >
        {{ t('dictionary.coverageTitle') }}
      </h2>
      <p class="mt-2 text-toned">
        {{ t('dictionary.coverageText') }}
      </p>
      <table class="mt-4 w-full text-left">
        <thead>
          <tr class="border-b border-inverted">
            <th
              scope="col"
              class="label-caps py-2 text-muted"
            >
              {{ t('dictionary.language') }}
            </th>
            <th
              scope="col"
              class="label-caps py-2 text-right text-muted"
            >
              {{ t('dictionary.headwords') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="code in sortedLanguages"
            :key="code"
            class="border-b border-default"
          >
            <th
              scope="row"
              class="py-2 font-normal"
            >
              {{ languageName(code) }}
            </th>
            <td class="py-2 text-right tabular-nums">
              {{ n(code === 'nl' ? stats.entries : stats.covered[code as LookupLanguage]) }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </UContainer>
</template>
