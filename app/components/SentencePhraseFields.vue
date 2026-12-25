<script setup lang="ts">
import { PERSONS } from '#lhx'

/**
 * The fields of one part of a sentence in the sentence builder: who or what it is, and for a noun its
 * article, its number, a quality before it and a postposition behind it.
 */
const props = defineProps<{
  /** What the part is called: "Who", "What". */
  legend: string
  help?: string
  /** A part that may be left out gets "none" as its first choice. */
  optional?: boolean
  /** A part that says with whom or where to takes a postposition. */
  withPostposition?: boolean
}>()

const fields = defineModel<PhraseFields>({ required: true })

const { t, locale } = useI18n()
const grammar = useGrammar()

const kindItems = computed(() => [
  ...(props.optional ? [{ value: NO_PHRASE, label: t('tools.sentenceBuilder.none') }] : []),
  ...PERSONS.map((person) => {
    const pronoun = grammar.rules.pronouns.find(candidate => candidate.person === person)!
    return { value: person, label: `${pronoun.lhx} · ${t(`grammar.person.${person}`)}` }
  }),
  { value: NOUN_PHRASE, label: t('tools.sentenceBuilder.aNoun') },
])
const determinerItems = computed(() => DETERMINERS.map(value => ({
  value,
  label: value === NO_DETERMINER
    ? t('grammar.article.none')
    : value === 'indefinite'
      ? `${grammar.rules.nouns.indefinite} · ${t('grammar.article.indefinite')}`
      : `-${grammar.rules.nouns.definite[value]} · ${t(`grammar.article.${value}`)}`,
})))
const postpositionItems = computed(() => [
  { value: NO_POSTPOSITION, label: t('tools.nounBuilder.noPostposition') },
  ...grammar.rules.postpositions.map(item => ({ value: item.lhx, label: `-${item.lhx} · ${item.nl}` })),
])
</script>

<template>
  <fieldset class="border-t border-default pt-4">
    <legend class="float-left mb-3 w-full font-serif text-xl font-bold text-highlighted">
      {{ legend }}
    </legend>
    <p
      v-if="help"
      class="clear-both mb-3 text-sm text-muted"
    >
      {{ help }}
    </p>
    <div class="clear-both grid gap-4 sm:grid-cols-2">
      <UFormField :label="t('tools.sentenceBuilder.whoOrWhat')">
        <USelect
          v-model="fields.kind"
          class="w-full"
          :items="kindItems"
        />
      </UFormField>
      <UFormField
        v-if="withPostposition && fields.kind !== NO_PHRASE"
        :label="t('grammar.role.postposition')"
        :help="locale === 'nl' ? undefined : t('grammar.dutchMeanings')"
      >
        <USelect
          v-model="fields.postposition"
          class="w-full"
          :items="postpositionItems"
        />
      </UFormField>
      <template v-if="fields.kind === NOUN_PHRASE">
        <UFormField
          class="sm:col-start-1"
          :label="t('tools.sentenceBuilder.noun')"
        >
          <UInput
            v-model="fields.stem"
            class="w-full"
            :lang="LHX_LANG"
            autocapitalize="off"
            autocomplete="off"
            spellcheck="false"
          />
        </UFormField>
        <UFormField :label="t('tools.sentenceBuilder.adjective')">
          <UInput
            v-model="fields.adjective"
            class="w-full"
            :lang="LHX_LANG"
            autocapitalize="off"
            autocomplete="off"
            spellcheck="false"
          />
        </UFormField>
        <UFormField :label="t('grammar.role.article')">
          <USelect
            v-model="fields.determiner"
            class="w-full"
            :items="determinerItems"
          />
        </UFormField>
        <UCheckbox
          v-model="fields.plural"
          class="self-end pb-2"
          :label="t('grammar.role.plural')"
        />
      </template>
    </div>
  </fieldset>
</template>
