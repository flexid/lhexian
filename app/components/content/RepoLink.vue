<script setup lang="ts">
import { repoFileUrl, repoPageUrl } from '#shared/contribute/forms'

/**
 * A link to the repository inside a text: `:repo-link[the licences]{path="LICENSING.md"}` for a file,
 * `:repo-link[Discussions]{page="discussions"}` for a page. The address of the repository is read from
 * the configuration, never written out.
 */
const props = defineProps<{
  /** A file, as a path from the root of the repository. */
  path?: string
  /** A page of the repository that is not a file. */
  page?: string
}>()

const { repoUrl } = useRuntimeConfig().public
const to = computed(() => (props.path ? repoFileUrl(repoUrl, props.path) : repoPageUrl(repoUrl, props.page ?? '')))
</script>

<template>
  <ULink
    :to="to"
    target="_blank"
    class="font-medium text-highlighted underline"
  >
    <slot mdc-unwrap="p" />
  </ULink>
</template>
