<script setup lang="ts">
/** Home page: the name, the brand line, the search field and one sentence that says this is a beginning. */
const { t, te } = useI18n()
const { languageVersion } = useRuntimeConfig().public

// A translation of the brand line is optional: the line itself always stays in English.
const brandLineLocal = computed(() => (te('site.brandLineLocal') ? t('site.brandLineLocal') : ''))
</script>

<template>
  <UContainer class="py-16 sm:py-24">
    <section
      class="flex flex-col items-center text-center"
      aria-labelledby="hero-title"
    >
      <BrandMark class="size-28 sm:size-36" />

      <h1
        id="hero-title"
        class="mt-8 text-6xl font-black sm:text-8xl"
      >
        {{ ENDONYM }}
      </h1>

      <p
        class="mt-6 font-serif text-2xl font-semibold text-highlighted sm:text-3xl"
        lang="en"
      >
        {{ BRAND_LINE }}
      </p>
      <p
        v-if="brandLineLocal"
        class="mt-2 text-lg text-muted"
      >
        {{ brandLineLocal }}
      </p>

      <HeroSearch class="mt-10" />

      <p class="mt-10 max-w-xl border-l-4 border-gold-500 bg-elevated px-5 py-4 text-left">
        {{ t('home.beginning', { version: languageVersion }) }}
      </p>
    </section>
  </UContainer>
</template>
