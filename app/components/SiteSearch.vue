<script setup lang="ts">
/**
 * The search field that is within reach on every page: a button in the header that opens a search palette.
 * The palette is loaded the first time it is asked for, so a page that is only read does not carry it.
 */
const { t } = useI18n()

const open = ref(false)
/** Whether the palette was asked for at least once. From then on it stays. */
const wanted = ref(false)

watch(open, (isOpen) => {
  if (isOpen) wanted.value = true
})

/** Fetches the palette when the visitor is about to open it, so the click itself does not wait. */
function prepare() {
  void preloadComponents('LazySiteSearchPalette')
}

defineShortcuts({
  '/': () => { open.value = true },
  'meta_k': () => { open.value = !open.value },
})
</script>

<template>
  <UButton
    color="neutral"
    variant="outline"
    icon="i-lucide-search"
    :aria-label="t('search.open')"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="open = true"
    @pointerenter="prepare"
    @focus="prepare"
  >
    <span class="hidden md:inline">{{ t('search.open') }}</span>
    <UKbd
      class="hidden xl:inline-flex"
      value="/"
    />
  </UButton>
  <LazySiteSearchPalette
    v-if="wanted"
    v-model:open="open"
  />
</template>
