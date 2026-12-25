<script setup lang="ts">
/** Copies a text to the clipboard and says so for a moment. */
const props = defineProps<{
  text: string
}>()

const { t } = useI18n()
// Nothing to click on paper.
const printing = usePrinting()
const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text)
  }
  catch {
    // Without permission to write to the clipboard there is nothing to report.
    return
  }
  copied.value = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    copied.value = false
  }, 2000)
}

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <UButton
    v-if="!printing"
    color="neutral"
    variant="ghost"
    size="sm"
    :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
    :aria-label="copied ? t('copy.done') : t('copy.label', { text })"
    @click="copy"
  />
  <span
    v-if="!printing"
    class="sr-only"
    aria-live="polite"
  >{{ copied ? t('copy.done') : '' }}</span>
</template>
