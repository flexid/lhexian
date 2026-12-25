<script setup lang="ts">
import { ARTICLES } from '#lhx'
import type { Article } from '#lhx'

/** The noun builder: stem, plural, article and postposition glued in their fixed order, with the l-rule in sight. */
const { t, locale } = useI18n()
const localePath = useLocalePath()
const grammar = useGrammar()
const lexicon = useLexicon()

const EXAMPLES = ['dir', 'husa', 'nako', 'pjør']
const NONE = 'none'

const word = useQueryField('word', EXAMPLES[0]!)
const feminine = ref(false)
const plural = ref(true)
const article = ref<Article | typeof NONE>('neutral')
const postposition = ref('kon')

const stem = computed(() => word.value.trim().toLowerCase())
const isWord = computed(() => /^\p{L}+$/u.test(stem.value))

const built = computed(() => {
  if (!isWord.value) return undefined
  return grammar.buildNoun({
    stem: stem.value,
    feminine: feminine.value,
    plural: plural.value,
    article: article.value === NONE ? undefined : article.value,
    postposition: postposition.value === NONE ? undefined : postposition.value,
  })
})
const forms = computed(() => (isWord.value ? grammar.nounForms(stem.value) : undefined))

/** Why the l did or did not slide in: the letters before the article decide. */
const linkNote = computed(() => {
  if (!built.value || article.value === NONE) return undefined
  const parts = built.value.parts
  const articleAt = parts.findIndex(part => part.role === 'article')
  const hasLink = parts.some(part => part.role === 'link')
  const before = parts.slice(0, articleAt - (hasLink ? 1 : 0)).map(part => part.text).join('')
  return t(hasLink ? 'tools.nounBuilder.linkYes' : 'tools.nounBuilder.linkNo', { letter: before.at(-1) })
})

const articleItems = computed(() => [
  { value: NONE, label: t('grammar.article.none') },
  ...ARTICLES.map(value => ({ value, label: `-${grammar.rules.nouns.definite[value]} · ${t(`grammar.article.${value}`)}` })),
])
const postpositionItems = computed(() => [
  { value: NONE, label: t('tools.nounBuilder.noPostposition') },
  ...grammar.rules.postpositions.map(item => ({ value: item.lhx, label: `-${item.lhx} · ${item.nl}` })),
])

const { data: meanings } = useLazyAsyncData(
  () => `noun-builder-${stem.value}`,
  async () => (isWord.value ? await lexicon.headwordsOf(stem.value) : []),
  { server: false, watch: [stem] },
)
</script>

<template>
  <ToolPage tool="nounBuilder">
    <UFormField
      class="mt-8"
      :label="t('tools.nounBuilder.field')"
    >
      <UInput
        v-model="word"
        size="xl"
        class="w-full"
        :lang="LHX_LANG"
        autocapitalize="off"
        autocomplete="off"
        spellcheck="false"
      />
    </UFormField>
    <p class="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
      {{ t('tools.tryOne') }}
      <UButton
        v-for="example in EXAMPLES"
        :key="example"
        size="xs"
        color="neutral"
        variant="outline"
        :lang="LHX_LANG"
        :label="example"
        @click="word = example"
      />
    </p>

    <div class="mt-6 grid gap-4 sm:grid-cols-2">
      <UFormField :label="t('grammar.role.article')">
        <USelect
          v-model="article"
          class="w-full"
          :items="articleItems"
        />
      </UFormField>
      <UFormField
        :label="t('grammar.role.postposition')"
        :help="locale === 'nl' ? undefined : t('grammar.dutchMeanings')"
      >
        <USelect
          v-model="postposition"
          class="w-full"
          :items="postpositionItems"
        />
      </UFormField>
      <UCheckbox
        v-model="plural"
        :label="t('grammar.role.plural')"
      />
      <UCheckbox
        v-model="feminine"
        :label="t('tools.nounBuilder.feminine')"
        :description="t('tools.nounBuilder.feminineHelp')"
      />
    </div>

    <div
      v-if="!built"
      class="mt-8 border-l-4 border-gold-500 bg-elevated px-5 py-4"
      role="status"
    >
      {{ t('tools.nounBuilder.notAWord') }}
    </div>

    <template v-else>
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
          class="mt-1 text-4xl break-words sm:text-5xl"
          aria-live="polite"
        >
          <LhxText
            class="font-serif font-bold"
            data-testid="built-noun"
          >
            {{ built.form }}
          </LhxText>
        </p>
        <WordChain
          class="mt-4"
          :parts="built.parts"
        />
        <p
          v-if="linkNote"
          class="mt-4 text-toned"
        >
          {{ linkNote }}
        </p>
        <p
          v-if="meanings?.length"
          class="mt-3"
        >
          <LhxText class="font-semibold">
            {{ stem }}
          </LhxText>:
          <template
            v-for="(meaning, index) in meanings"
            :key="meaning.nl"
          >
            <span v-if="index > 0">, </span>
            <NuxtLink
              :to="localePath(wordPath(meaning.nl))"
              lang="nl"
              class="underline decoration-primary underline-offset-4"
            >{{ meaning.nl }}</NuxtLink>
          </template>
        </p>
        <p
          v-else-if="meanings"
          class="mt-3 text-sm text-muted"
        >
          {{ t('tools.notInDictionary') }}
        </p>
      </section>

      <section
        v-if="forms"
        class="mt-8"
        aria-labelledby="forms-title"
      >
        <h2
          id="forms-title"
          class="text-2xl"
        >
          {{ t('tools.nounBuilder.allArticles') }}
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
              <td><LhxText>{{ forms.indefinite }}</LhxText></td>
              <td><LhxText>{{ forms.plural }}</LhxText></td>
            </tr>
            <tr
              v-for="item in ARTICLES"
              :key="item"
              class="border-b border-default"
            >
              <th
                scope="row"
                class="py-2 pe-4 font-normal text-muted"
              >
                {{ t(`grammar.article.${item}`) }}
              </th>
              <td><LhxText>{{ forms.definite[item] }}</LhxText></td>
              <td><LhxText>{{ forms.pluralDefinite[item] }}</LhxText></td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </ToolPage>
</template>
