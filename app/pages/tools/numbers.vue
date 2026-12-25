<script setup lang="ts">
import { LARGEST_REGULAR_NUMBER } from '#lhx'

/** Numbers: from digits to Lhexian and back, ordinals and the clock. */
const { t } = useI18n()
const grammar = useGrammar()

const digits = useQueryField('n', '21')
const value = computed(() => (/^\d{1,9}$/.test(digits.value.trim()) ? Number(digits.value.trim()) : undefined))
const words = computed(() => (value.value === undefined ? undefined : grammar.numberToWords(value.value)))
const ordinal = computed(() => (value.value === undefined ? undefined : grammar.ordinal(value.value)))

/** The other way round: a Lhexian number or ordinal, read back as digits. */
const spelled = ref('trietiez-eno')
const read = computed(() => {
  const cardinal = grammar.wordsToNumber(spelled.value)
  if (cardinal !== undefined) return { value: cardinal, ordinal: false }
  const position = grammar.ordinalToNumber(spelled.value)
  return position === undefined ? undefined : { value: position, ordinal: true }
})

const hour = ref(3)
const half = ref(true)
const hourItems = Array.from({ length: 23 }, (_, index) => ({ value: index + 1, label: String(index + 1) }))
const time = computed(() => grammar.clock(hour.value, half.value ? 30 : 0))
</script>

<template>
  <ToolPage tool="numbers">
    <section
      class="mt-8"
      aria-labelledby="to-words-title"
    >
      <h2
        id="to-words-title"
        class="text-2xl"
      >
        {{ t('tools.numbers.toWords') }}
      </h2>
      <UFormField
        class="mt-3"
        :label="t('tools.numbers.digits')"
      >
        <UInput
          v-model="digits"
          size="xl"
          class="w-full sm:w-60"
          inputmode="numeric"
          autocomplete="off"
        />
      </UFormField>
      <div
        class="mt-4 border-t-4 border-inverted bg-elevated px-6 py-5"
        aria-live="polite"
      >
        <template v-if="words">
          <p class="text-4xl break-words">
            <LhxText
              class="font-serif font-bold"
              data-testid="number-words"
            >
              {{ words }}
            </LhxText>
          </p>
          <p
            v-if="ordinal"
            class="mt-2 text-toned"
          >
            {{ t('grammar.role.ordinal') }}: <LhxText class="font-semibold text-highlighted">
              {{ ordinal }}
            </LhxText>
          </p>
        </template>
        <p v-else-if="value === undefined">
          {{ t('tools.numbers.notANumber') }}
        </p>
        <p v-else>
          {{ t('tools.numbers.notSettled', { largest: LARGEST_REGULAR_NUMBER }) }}
        </p>
      </div>
    </section>

    <section
      class="mt-10"
      aria-labelledby="to-digits-title"
    >
      <h2
        id="to-digits-title"
        class="text-2xl"
      >
        {{ t('tools.numbers.toDigits') }}
      </h2>
      <UFormField
        class="mt-3"
        :label="t('tools.numbers.words')"
      >
        <UInput
          v-model="spelled"
          size="xl"
          class="w-full"
          :lang="LHX_LANG"
          autocapitalize="off"
          autocomplete="off"
          spellcheck="false"
        />
      </UFormField>
      <p
        class="mt-4 border-t-4 border-inverted bg-elevated px-6 py-5"
        aria-live="polite"
      >
        <template v-if="read">
          <span
            class="font-serif text-4xl font-bold text-highlighted"
            data-testid="number-digits"
          >{{ read.value }}</span>
          <span
            v-if="read.ordinal"
            class="ms-3 text-toned"
          >{{ t('grammar.role.ordinal') }}</span>
        </template>
        <template v-else>
          {{ t('tools.numbers.notRead') }}
        </template>
      </p>
    </section>

    <section
      class="mt-10"
      aria-labelledby="clock-title"
    >
      <h2
        id="clock-title"
        class="text-2xl"
      >
        {{ t('tools.numbers.clock') }}
      </h2>
      <div class="mt-3 flex flex-wrap items-end gap-4">
        <UFormField :label="t('tools.numbers.hour')">
          <USelect
            v-model="hour"
            class="w-28"
            :items="hourItems"
          />
        </UFormField>
        <UCheckbox
          v-model="half"
          class="pb-2"
          :label="t('tools.numbers.half')"
        />
      </div>
      <p
        class="mt-4 border-t-4 border-inverted bg-elevated px-6 py-5 text-3xl"
        aria-live="polite"
      >
        <LhxText
          class="font-serif font-bold"
          data-testid="clock-time"
        >
          {{ time }}
        </LhxText>
      </p>
      <p class="mt-2 text-sm text-muted">
        {{ t('tools.numbers.clockNote') }}
      </p>
    </section>
  </ToolPage>
</template>
