<script setup lang="ts">
/** Site header: the mark and wordmark, the language switcher and the colour mode toggle. */
const localePath = useLocalePath()
</script>

<template>
  <UHeader
    :to="localePath('/')"
    :title="ENDONYM"
    :toggle="false"
  >
    <template #title>
      <BrandMark class="size-8" />
      <span class="font-serif text-2xl font-bold leading-none">{{ ENDONYM }}</span>
    </template>

    <template #right>
      <LanguageSwitcher />
      <UColorModeButton />
    </template>
  </UHeader>
</template>
