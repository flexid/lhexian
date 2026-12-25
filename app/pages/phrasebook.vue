<script setup lang="ts">
/** The phrasebook: what to say first, with how it sounds and a button to copy it. */
const { t } = useI18n()
const dutch = useDutchLang()

useHead({ title: () => t('phrasebook.title') })
useSeoMeta({ description: () => t('phrasebook.description') })
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <p class="label-caps text-secondary">
      {{ t('phrasebook.kicker') }}
    </p>
    <h1 class="mt-2 text-4xl sm:text-5xl">
      {{ t('phrasebook.title') }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t('phrasebook.lead') }}
    </p>
    <p
      v-if="dutch"
      class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3"
    >
      {{ t('phrasebook.dutchOnly') }}
    </p>

    <PhrasebookTable class="mt-8" />
  </UContainer>
</template>
