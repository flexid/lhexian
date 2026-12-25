<script setup lang="ts">
/** Site footer: who owns the language (everyone), the language version and the source repository. */
const { t } = useI18n()
const { repoUrl, languageVersion } = useRuntimeConfig().public
</script>

<template>
  <UFooter class="print:hidden">
    <template #left>
      <p class="text-sm text-muted">
        {{ t('footer.everyone') }}
      </p>
    </template>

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
