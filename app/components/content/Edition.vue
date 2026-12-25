<script setup lang="ts">
/** The version of the language and the month this copy was made: `:edition`. */
const { t } = useI18n()
const formats = useFormatLocale()
const { languageVersion, buildDate } = useRuntimeConfig().public

const date = computed(() => new Intl.DateTimeFormat(formats.value, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(buildDate)))
</script>

<template>
  <span>{{ t('downloads.edition', { version: languageVersion, date }) }}</span>
</template>
