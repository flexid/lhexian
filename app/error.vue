<script setup lang="ts">
import type { NuxtError } from '#app'

/** Error page, shown for unknown URLs and unexpected failures. */
const props = defineProps<{
  error: NuxtError
}>()

const { t } = useI18n()
const localePath = useLocalePath()

const isNotFound = computed(() => props.error.statusCode === 404)

useHead(() => ({
  title: isNotFound.value ? t('error.notFoundTitle') : t('error.genericTitle'),
}))

/** Clears the error and returns to the home page of the current language. */
function goHome() {
  return clearError({ redirect: localePath('/') })
}
</script>

<template>
  <UApp>
    <NuxtLayout>
      <UContainer class="py-24 text-center">
        <p class="font-serif text-7xl font-black text-gold-500">
          {{ error.statusCode }}
        </p>
        <h1 class="mt-4 text-3xl">
          {{ isNotFound ? t('error.notFoundTitle') : t('error.genericTitle') }}
        </h1>
        <p class="mx-auto mt-4 max-w-md text-muted">
          {{ isNotFound ? t('error.notFoundText') : t('error.genericText') }}
        </p>
        <UButton
          class="mt-8"
          size="lg"
          :label="t('error.home')"
          @click="goHome"
        />
      </UContainer>
    </NuxtLayout>
  </UApp>
</template>
