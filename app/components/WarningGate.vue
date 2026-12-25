<script setup lang="ts">
/**
 * Keeps rude pages behind a short warning. The visitor dismisses it once; the browser remembers that,
 * and nothing else does.
 */
defineProps<{
  /** False for a page that needs no warning: the content is then shown as it is. */
  active: boolean
}>()

const { t } = useI18n()
const localePath = useLocalePath()
const { state: accepted, ready } = useLocalStore('warning-accepted', () => false)
</script>

<template>
  <slot v-if="!active || accepted" />
  <div
    v-else
    class="mt-8 border-t-4 border-ember-500 bg-elevated px-5 py-5"
  >
    <h2 class="text-2xl">
      {{ t('warning.title') }}
    </h2>
    <p class="mt-2 text-toned">
      {{ t('warning.text') }}
    </p>
    <div class="mt-4 flex flex-wrap gap-3">
      <UButton
        color="secondary"
        :disabled="!ready"
        :label="t('warning.accept')"
        @click="accepted = true"
      />
      <UButton
        color="neutral"
        variant="outline"
        :to="localePath('/learn')"
        :label="t('warning.back')"
      />
    </div>
  </div>
</template>
