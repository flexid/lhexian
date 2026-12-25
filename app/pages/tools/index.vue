<script setup lang="ts">
/** The overview of the tools. They all run in the browser, on the same grammar engine. */
const { t } = useI18n()
const localePath = useLocalePath()

useHead({ title: () => t('tools.title') })
useSeoMeta({ description: () => t('tools.description') })
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <p class="label-caps text-secondary">
      {{ t('tools.kicker') }}
    </p>
    <h1 class="mt-2 text-4xl sm:text-5xl">
      {{ t('tools.title') }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t('tools.lead') }}
    </p>

    <ul class="mt-8 grid gap-4 sm:grid-cols-2">
      <li
        v-for="tool in TOOLS"
        :key="tool.id"
      >
        <NuxtLink
          :to="localePath(tool.path)"
          class="flex h-full flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented focus-visible:outline-2 focus-visible:outline-primary"
        >
          <UIcon
            :name="tool.icon"
            class="size-6 text-primary"
          />
          <span class="mt-3 font-serif text-2xl font-bold text-highlighted">{{ t(`tools.${tool.id}.title`) }}</span>
          <span class="mt-1 text-toned">{{ t(`tools.${tool.id}.description`) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </UContainer>
</template>
