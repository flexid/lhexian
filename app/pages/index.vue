<script setup lang="ts">
/** Home page: the name, the brand line, the search field and one sentence that says this is a beginning. */
const { t, te } = useI18n()
const localePath = useLocalePath()
const { languageVersion, repoUrl } = useRuntimeConfig().public

/** The three ways in. */
const entries = computed(() => [
  { id: 'learn', to: localePath('/learn'), icon: 'i-lucide-book-open' },
  { id: 'lookup', to: localePath('/dictionary'), icon: 'i-lucide-search' },
  { id: 'contribute', to: repoUrl, icon: 'i-lucide-git-pull-request', external: true },
] as const)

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

    <nav
      class="mx-auto mt-14 max-w-4xl"
      :aria-label="t('home.entries')"
    >
      <ul class="grid gap-4 sm:grid-cols-3">
        <li
          v-for="entry in entries"
          :key="entry.id"
        >
          <NuxtLink
            :to="entry.to"
            :target="'external' in entry ? '_blank' : undefined"
            class="flex h-full flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented focus-visible:outline-2 focus-visible:outline-primary"
          >
            <UIcon
              :name="entry.icon"
              class="size-6 text-primary"
            />
            <span class="mt-3 font-serif text-2xl font-bold text-highlighted">{{ t(`home.${entry.id}.title`) }}</span>
            <span class="mt-1 text-toned">{{ t(`home.${entry.id}.text`) }}</span>
          </NuxtLink>
        </li>
      </ul>
    </nav>
  </UContainer>
</template>
