<script setup lang="ts">
import phrasebook from '#build/language/phrasebook.mjs'

/** The phrasebook: every phrase with how to say it and a button to copy it. Read from the language data. */
const { t } = useI18n()
const { phrase: meaning } = useMeanings()
</script>

<template>
  <div class="phrasebook my-6">
    <section
      v-for="group in phrasebook"
      :key="group.group"
      class="mt-8 first:mt-0 print:mt-4"
    >
      <h2
        class="label-caps border-b border-inverted pb-1 font-sans text-secondary"
        :lang="meaning(group.group, group.tr).lang"
      >
        {{ meaning(group.group, group.tr).value }}
      </h2>
      <ul>
        <li
          v-for="phrase in group.phrases"
          :key="phrase.lhx"
          class="grid grid-cols-[1fr_auto] items-center gap-x-3 border-b border-default py-2 print:py-1 sm:grid-cols-[2fr_3fr_auto]"
        >
          <span
            class="col-span-2 text-toned sm:col-span-1"
            :lang="meaning(phrase.nl, phrase.tr).lang"
          >{{ meaning(phrase.nl, phrase.tr).value }}</span>
          <span class="flex flex-col">
            <LhxText class="text-lg print:text-base">{{ phrase.lhx }}</LhxText>
            <span class="text-sm italic text-muted">
              <span class="sr-only">{{ t('phrasebook.pronunciation') }}: </span>{{ phrase.pron }}
            </span>
          </span>
          <span class="flex items-center">
            <ListenButton
              v-if="phrase.audio"
              :file="phrase.audio"
              :text="phrase.lhx"
            />
            <CopyButton :text="phrase.lhx" />
          </span>
        </li>
      </ul>
    </section>
  </div>
</template>
