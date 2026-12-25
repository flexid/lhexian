<script setup lang="ts">
/**
 * Application root. Sets the language-dependent head tags (lang, hreflang alternates, canonical URL)
 * and the default title and description for every page.
 */
const { t } = useI18n()
const localeHead = useLocaleHead()

useHead(() => ({
  htmlAttrs: localeHead.value.htmlAttrs,
  link: localeHead.value.link,
  meta: localeHead.value.meta,
  titleTemplate: title => (title ? `${title} · ${ENDONYM}` : `${ENDONYM} · ${BRAND_LINE}`),
}))

useSeoMeta({
  description: () => `${BRAND_LINE} ${t('site.description')}`,
  ogSiteName: ENDONYM,
  ogType: 'website',
})
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
