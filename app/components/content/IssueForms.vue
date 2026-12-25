<script setup lang="ts">
import { ISSUE_FORM_ORDER, issueFormUrl } from '#shared/contribute/forms'
import type { IssueForm } from '#shared/contribute/forms'

/** The forms of the repository as buttons, for who would rather fill in a form than edit a file: `::issue-forms`. */
const { t } = useI18n()
const { repoUrl } = useRuntimeConfig().public

const ICONS: Record<IssueForm, string> = {
  newWord: 'i-lucide-plus',
  improvement: 'i-lucide-pencil',
  siteBug: 'i-lucide-bug',
}
</script>

<template>
  <ul
    class="my-6 flex flex-wrap gap-3"
    :aria-label="t('contribute.forms.label')"
  >
    <li
      v-for="(form, index) in ISSUE_FORM_ORDER"
      :key="form"
    >
      <UButton
        :to="issueFormUrl(repoUrl, form)"
        target="_blank"
        :color="index === 0 ? 'primary' : 'neutral'"
        :variant="index === 0 ? 'solid' : 'outline'"
        :icon="ICONS[form]"
        :label="t(`contribute.forms.${form}`)"
      />
    </li>
  </ul>
</template>
