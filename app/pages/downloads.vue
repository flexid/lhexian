<script setup lang="ts">
import manifests from '#build/downloads.mjs'
import { fallbackLocale } from '~~/i18n/locales'

/**
 * The PDFs: what is in each, and how large it is. The lists come from the manifests that `pnpm build:pdf`
 * writes, one per language; the PDFs are rebuilt for every publication of the site, from the same state of
 * the language.
 */
const { t, locale } = useI18n()
const formats = useFormatLocale()
const { baseURL } = useRuntimeConfig().app
const { languageName } = useLanguageNames()

usePageHead(() => t('downloads.title'), () => t('downloads.description'))

/** The editions: first the one in the language of the visitor, or else the one in the fallback language. */
const editions = computed(() => {
  const own = manifests[locale.value] ?? manifests[fallbackLocale]
  return [...(own ? [own] : []), ...Object.values(manifests).filter(manifest => manifest !== own)]
})
/** The month of the build, in the language of the visitor. */
const date = computed(() => editions.value[0] && new Intl.DateTimeFormat(formats.value, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(editions.value[0].built)))
/** The language of an edition, when it is not the language of the page. */
const otherLanguage = (language: string) => (language !== locale.value ? language : undefined)

/** A size as people write it: megabytes with one decimal, in the notation of the visitor's language. */
function size(bytes: number): string {
  return `${(bytes / 1_000_000).toLocaleString(formats.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
}

/** What a file is, on one line: its kind, length and size, and its language when there is more than one edition. */
function details(file: { pages: number, bytes: number }, language: string): string {
  const parts = ['PDF', t('downloads.pages', { count: file.pages.toLocaleString(formats.value) }), size(file.bytes)]
  if (editions.value.length > 1) parts.push(languageName(language))
  return parts.join(' · ')
}
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <p class="label-caps text-secondary">
      {{ t('downloads.kicker') }}
    </p>
    <h1 class="mt-2 text-4xl sm:text-5xl">
      {{ t('downloads.title') }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t('downloads.lead') }}
    </p>

    <template v-if="editions[0]">
      <p class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3">
        {{ t('downloads.edition', { version: editions[0].version, date }) }}.
      </p>

      <ul
        v-for="edition in editions"
        :key="edition.language"
        class="mt-8 grid gap-4"
      >
        <li
          v-for="file in edition.files"
          :key="file.file"
          class="flex flex-col gap-4 border-t-4 border-inverted bg-elevated px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2
              class="text-2xl"
              :lang="otherLanguage(edition.language)"
            >
              {{ file.title }}
            </h2>
            <p class="mt-1 text-toned">
              {{ t(`downloads.kind.${file.kind}`) }}
            </p>
            <p class="mt-2 text-sm text-muted">
              {{ details(file, edition.language) }}
            </p>
          </div>
          <UButton
            :href="`${baseURL}downloads/${file.file}`"
            :download="file.file"
            external
            icon="i-lucide-download"
            :label="t('downloads.download')"
            :aria-label="t('downloads.downloadFile', { title: file.title, size: size(file.bytes) })"
            class="shrink-0 self-start sm:self-center"
          />
        </li>
      </ul>

      <h2 class="mt-12 text-2xl">
        {{ t('downloads.licenceTitle') }}
      </h2>
      <p class="mt-3 text-toned">
        {{ t('downloads.licence') }}
      </p>
    </template>

    <p
      v-else
      class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3"
    >
      {{ t('downloads.missing') }}
    </p>
  </UContainer>
</template>
