<script setup lang="ts">
/** Pronunciation: where the stress falls and how a word sounds, worked out from the rules. */
const { t } = useI18n()
const grammar = useGrammar()

const EXAMPLES = ['badjorlen', 'konavenpifp', 'tamien', 'eirbizzem']

const text = useQueryField('text', EXAMPLES[0]!)
const words = computed(() =>
  grammar.tokenise(text.value)
    .filter(token => token.word)
    // A number with a hyphen is said as two words.
    .flatMap(token => token.text.split('-'))
    .slice(0, 30)
    .map(word => ({ word, ...grammar.pronounce(word) })),
)

/** The letters that sound different from what a Dutch reader expects, as the rules list them. */
const sounds = Object.entries(grammar.rules.graphemes).map(([letters, sound]) => ({
  letters: letters === 'final_e' ? '-e' : letters,
  ...sound,
}))
</script>

<template>
  <ToolPage tool="pronunciation">
    <UFormField
      class="mt-8"
      :label="t('tools.pronunciation.field')"
    >
      <UInput
        v-model="text"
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
        @click="text = example"
      />
    </p>

    <section
      class="mt-8"
      :aria-label="t('tools.result')"
      aria-live="polite"
    >
      <ul class="space-y-4">
        <li
          v-for="(item, index) in words"
          :key="`${index}-${item.word}`"
          class="border-t-4 border-inverted bg-elevated px-6 py-5"
        >
          <p class="text-3xl">
            <LhxText class="font-serif font-bold">
              <template
                v-for="(syllable, position) in item.syllables"
                :key="position"
              >
                <span
                  v-if="position > 0"
                  class="text-muted"
                  aria-hidden="true"
                >·</span><span :class="position === item.stress && item.syllables.length > 1 ? 'text-secondary underline decoration-4 underline-offset-8' : ''">{{ syllable }}</span>
              </template>
            </LhxText>
          </p>
          <dl class="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
            <dt class="text-muted">
              {{ t('tools.pronunciation.respelling') }}
            </dt>
            <dd
              lang="nl"
              class="font-semibold text-highlighted"
              data-testid="respelling"
            >
              {{ item.respelling }}
            </dd>
            <dt class="text-muted">
              {{ t('tools.pronunciation.ipa') }}
            </dt>
            <dd>/{{ item.ipa }}/</dd>
          </dl>
        </li>
      </ul>
      <p
        v-if="words.length === 0"
        class="border-l-4 border-gold-500 bg-elevated px-5 py-4"
      >
        {{ t('tools.pronunciation.empty') }}
      </p>
    </section>

    <section
      class="mt-10"
      aria-labelledby="stress-title"
    >
      <h2
        id="stress-title"
        class="text-2xl"
      >
        {{ t('tools.pronunciation.stressTitle') }}
      </h2>
      <ol class="mt-2 list-decimal space-y-1 ps-6">
        <li>
          <i18n-t keypath="tools.pronunciation.stress1">
            <template #suffix>
              <LhxText class="font-semibold">
                -pifp
              </LhxText>
            </template>
          </i18n-t>
        </li>
        <li>{{ t('tools.pronunciation.stress2') }}</li>
        <li>{{ t('tools.pronunciation.stress3') }}</li>
      </ol>
    </section>

    <section
      class="mt-10"
      aria-labelledby="sounds-title"
    >
      <h2
        id="sounds-title"
        class="text-2xl"
      >
        {{ t('tools.pronunciation.soundsTitle') }}
      </h2>
      <p class="mt-1 text-sm text-muted">
        {{ t('tools.pronunciation.soundsNote') }}
      </p>
      <table class="mt-2 w-full text-left">
        <thead>
          <tr class="border-b border-inverted">
            <th
              scope="col"
              class="label-caps py-2 text-muted"
            >
              {{ t('tools.pronunciation.letters') }}
            </th>
            <th
              scope="col"
              class="label-caps py-2 text-muted"
            >
              {{ t('tools.pronunciation.ipa') }}
            </th>
            <th
              scope="col"
              class="label-caps py-2 text-muted"
            >
              {{ t('tools.pronunciation.soundsLike') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="sound in sounds"
            :key="sound.letters"
            class="border-b border-default"
          >
            <th
              scope="row"
              class="py-2 pe-4"
            >
              <LhxText>{{ sound.letters }}</LhxText>
            </th>
            <td class="pe-4">
              /{{ sound.ipa }}/
            </td>
            <td>
              {{ sound.nl }}
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </ToolPage>
</template>
