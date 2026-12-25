<script setup lang="ts">
/** Site footer: who owns the language (everyone), the PDFs, the language version and the source repository. */
const { t } = useI18n()
const { repoUrl, languageVersion } = useRuntimeConfig().public
const localePath = useLocalePath()
</script>

<template>
  <UFooter class="print:hidden">
    <template #left>
      <p class="text-sm text-muted">
        {{ t('footer.everyone') }}
      </p>
    </template>

    <ULink
      :to="localePath('/downloads')"
      class="text-sm font-medium text-toned underline hover:text-highlighted"
    >
      {{ t('nav.downloads') }}
    </ULink>

    <template #right>
      <p class="text-sm text-muted">
        {{ t('footer.languageVersion', { version: languageVersion }) }}
      </p>
      <UButton
        color="neutral"
        variant="link"
        :to="repoUrl"
        target="_blank"
        icon="i-lucide-git-pull-request"
        :label="t('footer.source')"
      />
    </template>
  </UFooter>
</template>
