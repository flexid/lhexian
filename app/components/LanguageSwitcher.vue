<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

/**
 * Switches the interface language and stays on the same page.
 * Languages are listed by their own name, alphabetically by code. No flags, anywhere.
 */
const { locale, locales, t } = useI18n()
const switchLocalePath = useSwitchLocalePath()

const current = computed(() => locales.value.find(l => l.code === locale.value))

const items = computed<DropdownMenuItem[]>(() =>
  locales.value.map(l => ({
    label: l.name ?? l.code,
    to: switchLocalePath(l.code),
    // The current language carries a check mark; the others keep the space free so the names line up.
    icon: l.code === locale.value ? 'i-lucide-check' : 'i-lucide-minus',
    active: l.code === locale.value,
  })),
)
</script>

<template>
  <UDropdownMenu :items="items">
    <UButton
      color="neutral"
      variant="ghost"
      icon="i-lucide-languages"
      trailing-icon="i-lucide-chevron-down"
      :aria-label="t('a11y.chooseLanguage', { current: current?.name ?? locale })"
    >
      <!-- Where the full menu first fits in the header, the name of the language makes way for it. -->
      <span class="hidden sm:inline lg:hidden xl:inline">{{ current?.name ?? locale }}</span>
    </UButton>
  </UDropdownMenu>
</template>
