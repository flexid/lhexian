<script setup lang="ts">
/** Default layout: skip link, header, main content, footer. */
const { t } = useI18n()
</script>

<template>
  <div>
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:bg-inverted focus:px-4 focus:py-2 focus:text-inverted"
    >
      {{ t('a11y.skipToContent') }}
    </a>

    <AppHeader />

    <UMain
      id="main"
      tabindex="-1"
    >
      <slot />
    </UMain>

    <AppFooter />
  </div>
</template>
