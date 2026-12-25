<script setup lang="ts">
/**
 * Application root. Sets the language-dependent head tags (lang, hreflang alternates, canonical URL),
 * the icons, the picture for a shared link, and the default title and description for every page.
 */
const { t } = useI18n()
const localeHead = useLocaleHead()
const { siteUrl } = useRuntimeConfig().public

/** The mark as the icon of the site: one drawing for a tab, one picture for a home screen. */
const icons = [
  { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
] as const

useHead(() => ({
  htmlAttrs: localeHead.value.htmlAttrs,
  link: [...icons, ...(localeHead.value.link ?? [])],
  meta: localeHead.value.meta,
  titleTemplate: title => (title ? `${title} · ${ENDONYM}` : `${ENDONYM} · ${t('site.brandLine')}`),
}))

useSeoMeta({
  description: () => `${t('site.brandLine')} ${t('site.description')}`,
  // What a shared link says when the page has no title or description of its own.
  ogTitle: () => `${ENDONYM} · ${t('site.brandLine')}`,
  ogDescription: () => `${t('site.brandLine')} ${t('site.description')}`,
  ogSiteName: ENDONYM,
  ogType: 'website',
  // The picture a link shows when it is shared: the mark, the name and the brand line as first written.
  ogImage: `${siteUrl}/og-image.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: `${ENDONYM}. ${BRAND_LINE}`,
  twitterCard: 'summary_large_image',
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
