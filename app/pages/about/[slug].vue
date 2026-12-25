<script setup lang="ts">
/** A page about the site itself: the sources and licences, privacy, contact. The text is written in `content/`. */
const { t, locale } = useI18n()
const { languageName } = useLanguageNames()
const route = useRoute()

const { data: page } = await useAboutPage(() => String(route.params.slug))

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

/** The language of the page when it is shown in another language than the visitor chose. */
const shownIn = computed(() => (page.value && page.value.lang !== locale.value ? page.value.lang : undefined))

useHead({ title: () => page.value?.title })
useSeoMeta({ description: () => page.value?.description })
</script>

<template>
  <UContainer
    v-if="page"
    class="max-w-3xl py-10 sm:py-14"
  >
    <p class="label-caps text-secondary">
      {{ t('about.kicker') }}
    </p>
    <h1
      class="mt-2 text-4xl sm:text-5xl"
      :lang="shownIn"
    >
      {{ page.title }}
    </h1>
    <p
      class="mt-4 text-lg text-toned"
      :lang="shownIn"
    >
      {{ page.description }}
    </p>
    <p
      v-if="shownIn"
      class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3"
    >
      {{ t('contribute.notTranslated', { language: languageName(locale), shown: languageName(shownIn) }) }}
    </p>
    <ContentRenderer
      :value="page"
      class="lesson mt-8"
      :lang="shownIn"
    />
  </UContainer>
</template>
