<script setup lang="ts">
import { PERSONS } from '#lhx'

/** The conjugator: every tense and mood of a verb, worked out from the rules. */
const { t } = useI18n()
const localePath = useLocalePath()
const grammar = useGrammar()
const lexicon = useLexicon()

const EXAMPLES = ['drikken', 'amon', 'kwilyon', 'dasten']

const verb = useQueryField('verb', EXAMPLES[0]!)
const conjugation = computed(() => grammar.conjugate(verb.value))
const pronouns = Object.fromEntries(grammar.rules.pronouns.map(pronoun => [pronoun.person, pronoun.lhx]))

/** What the verb means, looked up in the browser. The forms do not wait for it. */
const { data: meanings } = useLazyAsyncData(
  () => `conjugator-${conjugation.value?.infinitive}`,
  async () => {
    if (!conjugation.value) return []
    return (await lexicon.headwordsOf(conjugation.value.infinitive)).filter(headword => headword.pos === 'verb')
  },
  { server: false, watch: [() => conjugation.value?.infinitive] },
)

const tenses = computed(() => {
  const forms = conjugation.value
  if (!forms) return []
  return [
    { id: 'past', form: forms.past },
    { id: 'perfect', form: forms.perfect },
    { id: 'pluperfect', form: forms.pluperfect },
    { id: 'future', form: forms.future },
    { id: 'future_perfect', form: forms.futurePerfect },
    { id: 'conditional', form: forms.conditional },
    { id: 'conditional_perfect', form: forms.conditionalPerfect },
  ]
})

/** A command or a wish, written the Lhexian way: one mark in front, a full stop at the end. */
const exclaim = (form: string) => `¡${form[0]!.toUpperCase()}${form.slice(1)}.`

const moods = computed(() => {
  const forms = conjugation.value
  if (!forms) return []
  return [
    { id: 'imperative', form: exclaim(forms.imperative) },
    { id: 'prohibition', form: exclaim(forms.prohibition) },
    { id: 'optative', form: exclaim(forms.optative) },
    { id: 'hortative', form: exclaim(forms.hortative) },
    { id: 'passive', form: `${forms.passive.present} · ${forms.passive.past}` },
    { id: 'quality', form: `${forms.participle} · ${forms.progressiveForm}` },
  ]
})
</script>

<template>
  <ToolPage tool="conjugator">
    <UFormField
      class="mt-8"
      :label="t('tools.conjugator.field')"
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
        @click="verb = example"
      />
    </p>

    <div
      v-if="!conjugation"
      class="mt-8 border-l-4 border-gold-500 bg-elevated px-5 py-4"
      role="status"
    >
      {{ t('tools.conjugator.notAVerb') }}
    </div>

    <template v-else>
      <header class="mt-8 border-t-4 border-inverted bg-elevated px-6 py-5">
        <p class="label-caps text-secondary">
          {{ t(`grammar.class.${conjugation.class}`) }}
        </p>
        <h2 class="mt-1 text-4xl">
          <LhxText>{{ conjugation.infinitive }}</LhxText>
        </h2>
        <p class="mt-2 text-toned">
          {{ t('grammar.role.stem') }}: <LhxText class="font-semibold text-highlighted">
            {{ conjugation.stem }}
          </LhxText>
        </p>
        <p
          v-if="meanings?.length"
          class="mt-1"
        >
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
          class="mt-1 text-sm text-muted"
        >
          {{ t('tools.notInDictionary') }}
        </p>
        <p
          v-if="conjugation.irregular"
          class="mt-2 text-toned"
        >
          {{ t('tools.conjugator.irregular') }}
        </p>
      </header>

      <section
        class="mt-8"
        aria-labelledby="present-title"
      >
        <h2
          id="present-title"
          class="text-2xl"
        >
          {{ t('grammar.tense.present') }}
        </h2>
        <p class="mt-1 text-sm text-muted">
          {{ t('tools.conjugator.presentNote') }}
        </p>
        <table class="mt-2 w-full text-left">
          <thead>
            <tr class="border-b border-inverted">
              <td />
              <th
                scope="col"
                class="label-caps py-2 pe-4 text-muted"
              >
                {{ t('grammar.tense.present') }}
              </th>
              <th
                scope="col"
                class="label-caps py-2 text-muted"
              >
                {{ t('grammar.mood.progressive') }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="person in PERSONS"
              :key="person"
              class="border-b border-default"
            >
              <th
                scope="row"
                class="py-2 pe-4 font-normal"
              >
                <LhxText class="font-semibold">
                  {{ pronouns[person] }}
                </LhxText>
                <span class="ms-2 text-sm text-muted">{{ t(`grammar.person.${person}`) }}</span>
              </th>
              <td class="pe-4">
                <LhxText>{{ conjugation.present[person] }}</LhxText>
              </td>
              <td><LhxText>{{ conjugation.progressive[person] }}</LhxText></td>
            </tr>
          </tbody>
        </table>
      </section>

      <section
        class="mt-8"
        aria-labelledby="tenses-title"
      >
        <h2
          id="tenses-title"
          class="text-2xl"
        >
          {{ t('tools.conjugator.otherTenses') }}
        </h2>
        <p class="mt-1 text-sm text-muted">
          {{ t('tools.conjugator.otherTensesNote') }}
        </p>
        <table class="mt-2 w-full text-left">
          <tbody>
            <tr
              v-for="tense in tenses"
              :key="tense.id"
              class="border-b border-default"
            >
              <th
                scope="row"
                class="w-1/2 py-2 pe-4 font-normal text-muted"
              >
                {{ t(`grammar.tense.${tense.id}`) }}
              </th>
              <td><LhxText>{{ tense.form }}</LhxText></td>
            </tr>
          </tbody>
        </table>
      </section>

      <section
        class="mt-8"
        aria-labelledby="moods-title"
      >
        <h2
          id="moods-title"
          class="text-2xl"
        >
          {{ t('tools.conjugator.moods') }}
        </h2>
        <table class="mt-2 w-full text-left">
          <tbody>
            <tr
              v-for="mood in moods"
              :key="mood.id"
              class="border-b border-default"
            >
              <th
                scope="row"
                class="w-1/2 py-2 pe-4 font-normal text-muted"
              >
                {{ t(`grammar.mood.${mood.id}`) }}
              </th>
              <td><LhxText>{{ mood.form }}</LhxText></td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </ToolPage>
</template>
