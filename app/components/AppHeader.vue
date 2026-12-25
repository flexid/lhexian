<script setup lang="ts">
/** Site header: the mark and wordmark, the main menu, search, the language switcher and the colour mode toggle. */
const localePath = useLocalePath()
const items = useMainNavigation()
</script>

<template>
  <UHeader
    class="print:hidden"
    :to="localePath('/')"
    :title="ENDONYM"
  >
    <template #title>
      <BrandMark class="size-8" />
      <span class="font-serif text-2xl font-bold leading-none">{{ ENDONYM }}</span>
    </template>

    <UNavigationMenu
      :items="items"
      variant="link"
    />

    <template #right>
      <SiteSearch />
      <LanguageSwitcher />
      <UColorModeButton />
    </template>

    <template #body>
      <UNavigationMenu
        :items="items"
        orientation="vertical"
        class="-mx-2.5"
      />
    </template>
  </UHeader>
</template>
