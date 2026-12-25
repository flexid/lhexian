<script setup lang="ts">
/** The frame of a tool: where you are, what the tool is called and what it does. */
const props = defineProps<{
  tool: ToolId
}>()

const { t } = useI18n()
const localePath = useLocalePath()

useHead({ title: () => t(`tools.${props.tool}.title`) })
useSeoMeta({ description: () => t(`tools.${props.tool}.description`) })
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <UBreadcrumb :items="[{ label: t('tools.title'), to: localePath('/tools') }, { label: t(`tools.${tool}.title`) }]" />
    <h1 class="mt-6 text-4xl sm:text-5xl">
      {{ t(`tools.${tool}.title`) }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t(`tools.${tool}.description`) }}
    </p>
    <slot />
  </UContainer>
</template>
