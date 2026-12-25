<script setup lang="ts">
/** Site footer: who owns the language (everyone), how to contribute, the PDFs, the language version and the source repository. */
const { t } = useI18n()
const { repoUrl, languageVersion } = useRuntimeConfig().public
const localePath = useLocalePath()

/** The pages that are linked from every page. */
const links = [
  { to: '/contribute', label: 'nav.contribute' },
  { to: '/downloads', label: 'nav.downloads' },
  { to: '/about/licences', label: 'footer.licences' },
  { to: '/about/privacy', label: 'footer.privacy' },
  { to: '/about/contact', label: 'footer.contact' },
]
</script>

<template>
  <UFooter class="print:hidden">
    <template #left>
      <p class="text-sm text-muted">
        {{ t('footer.everyone') }}
      </p>
    </template>

    <ul class="flex flex-wrap justify-center gap-x-5 gap-y-1">
      <li
        v-for="link in links"
        :key="link.to"
      >
        <ULink
          :to="localePath(link.to)"
          class="text-sm font-medium text-toned underline hover:text-highlighted"
        >
          {{ t(link.label) }}
        </ULink>
      </li>
    </ul>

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
