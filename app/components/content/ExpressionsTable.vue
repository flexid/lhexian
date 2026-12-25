<script setup lang="ts">
import slang from '#build/language/slang.mjs'
import { EXPRESSION_SECTIONS } from '#shared/language/types'
import type { ExpressionSection } from '#shared/language/types'

/**
 * Expressions from the language data, section by section: what is said, how it sounds, what a speaker of
 * the visitor's language would say and what it says word for word.
 */
const props = defineProps<{
  /** The sections to show, separated by commas, in the order given. */
  sections: string
  /** Show how strong each expression is. */
  strength?: boolean
}>()

const { t } = useI18n()
const { phrase: meaning } = useMeanings()

const shown = computed(() => props.sections.split(',')
  .map(name => name.trim())
  .filter((name): name is ExpressionSection => (EXPRESSION_SECTIONS as readonly string[]).includes(name)))

const STRONGEST = 4
</script>

<template>
  <div class="my-6">
    <section
      v-for="section in shown"
      :key="section"
      class="mt-8 first:mt-0 print:mt-4"
    >
      <h2 class="label-caps border-b border-inverted pb-1 font-sans text-secondary">
        {{ t(`expressions.section.${section}`) }}
      </h2>
      <ul>
        <li
          v-for="expression in slang.expressions[section]"
          :key="expression.lhx"
          class="grid gap-x-4 border-b border-default py-2 print:py-1 sm:grid-cols-[2fr_3fr]"
        >
          <span class="flex flex-col">
            <LhxText class="text-lg print:text-base">{{ expression.lhx }}</LhxText>
            <span class="flex items-center gap-1 text-sm italic text-muted">
              {{ expression.pron }}
              <ListenButton
                v-if="expression.audio"
                :file="expression.audio"
                :text="expression.lhx"
              />
            </span>
          </span>
          <span class="flex flex-col">
            <span
              class="text-default"
              :lang="meaning(expression.nl, expression.tr).lang"
            >{{ meaning(expression.nl, expression.tr).value }}</span>
            <span
              v-if="expression.literal"
              class="text-sm text-muted"
              :lang="meaning(expression.literal, expression.literalTr).lang"
            >{{ meaning(expression.literal, expression.literalTr).value }}</span>
            <span
              v-if="strength && expression.strength"
              class="mt-1 flex items-center gap-1"
            >
              <span
                v-for="step in STRONGEST"
                :key="step"
                class="size-2 rounded-full"
                :class="step <= expression.strength ? 'bg-ember-500' : 'bg-accented'"
                aria-hidden="true"
              />
              <span class="sr-only">{{ t('expressions.strength', { strength: expression.strength, strongest: STRONGEST }) }}</span>
            </span>
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>
