<script setup lang="ts">
import manifest from '#build/downloads.mjs'

/**
 * The PDFs: what is in each, and how large it is. The list comes from the manifest that `pnpm build:pdf`
 * writes; the PDFs are rebuilt for every publication of the site, from the same state of the language.
 */
const { t, locale } = useI18n()
const { baseURL } = useRuntimeConfig().app
const { languageName } = useLanguageNames()

useHead({ title: () => t('downloads.title') })
useSeoMeta({ description: () => t('downloads.description') })

/** The month of the build, in the language of the visitor. */
const date = computed(() => manifest && new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(manifest.built)))
/** The language of the PDFs, when it is not the language of the page. */
const fileLang = computed(() => (manifest && manifest.language !== locale.value ? manifest.language : undefined))

/** A size as people write it: megabytes with one decimal, in the notation of the visitor's language. */
function size(bytes: number): string {
  return `${(bytes / 1_000_000).toLocaleString(locale.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`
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

    <template v-if="manifest">
      <p class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3">
        <strong class="font-bold text-highlighted">{{ t('downloads.dutchOnly') }}</strong>
        {{ t('downloads.edition', { version: manifest.version, date }) }}.
      </p>

      <ul class="mt-8 grid gap-4">
        <li
          v-for="file in manifest.files"
          :key="file.file"
          class="flex flex-col gap-4 border-t-4 border-inverted bg-elevated px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2
              class="text-2xl"
              :lang="fileLang"
            >
              {{ file.title }}
            </h2>
            <p class="mt-1 text-toned">
              {{ t(`downloads.kind.${file.kind}`) }}
            </p>
            <p class="mt-2 text-sm text-muted">
              PDF · {{ t('downloads.pages', { count: file.pages.toLocaleString(locale) }) }} · {{ size(file.bytes) }}
              <template v-if="fileLang">
                · {{ languageName(manifest.language) }}
              </template>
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
