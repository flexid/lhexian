<script setup lang="ts">
/**
 * Plays the recording of a word or a phrase. There is a button only where a recording exists; everywhere
 * else the site shows the pronunciation in letters. Recordings are of people, never of a synthetic voice.
 */
const props = defineProps<{
  /** Path of the recording below `public/audio/`. */
  file: string
  /** What is said, for the label of the button. */
  text: string
}>()

const { t } = useI18n()
const { baseURL } = useRuntimeConfig().app
// Nothing to listen to on paper.
const printing = usePrinting()
const playing = ref(false)
let audio: HTMLAudioElement | undefined

function toggle() {
  if (!audio) {
    audio = new Audio(`${baseURL}audio/${props.file}`)
    const stopped = () => {
      playing.value = false
    }
    audio.addEventListener('ended', stopped)
    audio.addEventListener('pause', stopped)
    audio.addEventListener('error', stopped)
    audio.addEventListener('play', () => {
      playing.value = true
    })
  }
  if (playing.value) {
    audio.pause()
    audio.currentTime = 0
  }
  else {
    // A recording that cannot be played leaves the button as it was.
    audio.play().catch(() => {})
  }
}

onBeforeUnmount(() => audio?.pause())
</script>

<template>
  <UButton
    v-if="!printing"
    color="neutral"
    variant="ghost"
    size="sm"
    :icon="playing ? 'i-lucide-square' : 'i-lucide-volume-2'"
    :aria-label="playing ? t('audio.stop') : t('audio.listen', { text })"
    :aria-pressed="playing"
    @click="toggle"
  />
</template>
