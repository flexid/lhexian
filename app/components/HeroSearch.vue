<script setup lang="ts">
/**
 * The search field of the home page. It only takes the visitor to the dictionary page with the query;
 * the home page itself loads no dictionary data.
 */
const { t } = useI18n()
const localePath = useLocalePath()

const term = ref('')

async function submit() {
  const text = term.value.trim()
  await navigateTo({ path: localePath('/dictionary'), query: text === '' ? {} : { q: text } })
}
</script>

<template>
  <form
    role="search"
    class="flex w-full max-w-xl gap-2"
    @submit.prevent="submit"
  >
    <UInput
      v-model="term"
      size="xl"
      class="flex-1"
      icon="i-lucide-search"
      type="search"
      :placeholder="t('search.placeholder')"
      :aria-label="t('search.title')"
    />
    <UButton
      type="submit"
      size="xl"
      :label="t('search.submit')"
    />
  </form>
</template>
