<script setup lang="ts">
/**
 * The page about contributing: what you can contribute, the two ways to do it, which file is for what,
 * and the guidelines. The file map and the guidelines are the same text as in CONTRIBUTING.md.
 */
const { t, locale } = useI18n()
const { languageName } = useLanguageNames()

const { data: parts } = await useContributeParts()

/** The parts in the order of the page. */
const PART_ORDER = ['index', 'files', 'guidelines'] as const
const shown = computed(() => PART_ORDER.map(slug => parts.value[slug]).filter(part => part !== undefined))
const intro = computed(() => parts.value.index)

if (!intro.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

/** The sections of the page, for the list at the top. */
const sections = computed(() => shown.value.flatMap(part => (part.body.toc?.links ?? []).map(link => ({ id: link.id, text: link.text, lang: part.lang }))))

/** The language of a part that is shown in another language than the page. */
const langOf = (lang: string) => (lang !== locale.value ? lang : undefined)
/** The language the page is shown in when it has no translation yet. */
const shownIn = computed(() => shown.value.find(part => part.lang !== locale.value)?.lang)

useHead({ title: () => intro.value?.title })
useSeoMeta({ description: () => intro.value?.description })
</script>

<template>
  <UContainer
    v-if="intro"
    class="max-w-3xl py-10 sm:py-14"
  >
    <p class="label-caps text-secondary">
      {{ t('contribute.kicker') }}
    </p>
    <h1
      class="mt-2 text-4xl sm:text-5xl"
      :lang="langOf(intro.lang)"
    >
      {{ intro.title }}
    </h1>
    <p
      class="mt-4 text-lg text-toned"
      :lang="langOf(intro.lang)"
    >
      {{ intro.description }}
    </p>

    <p
      v-if="shownIn"
      class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3"
    >
      {{ t('contribute.notTranslated', { language: languageName(locale), shown: languageName(shownIn) }) }}
    </p>

    <nav
      class="mt-8 border-y border-default py-4"
      aria-labelledby="contribute-sections"
    >
      <h2
        id="contribute-sections"
        class="label-caps text-muted"
      >
        {{ t('contribute.onThisPage') }}
      </h2>
      <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <li
          v-for="section in sections"
          :key="section.id"
        >
          <a
            :href="`#${section.id}`"
            :lang="langOf(section.lang)"
            class="font-medium text-highlighted underline"
          >{{ section.text }}</a>
        </li>
      </ul>
    </nav>

    <!-- Each part carries its slug as an anchor, so other pages can link to `#guidelines` in every language. -->
    <ContentRenderer
      v-for="part in shown"
      :id="part.slug === 'index' ? undefined : part.slug"
      :key="part.slug"
      :value="part"
      class="lesson mt-8 scroll-mt-(--ui-header-height)"
      :lang="langOf(part.lang)"
    />
  </UContainer>
</template>
