<script setup lang="ts">
/**
 * A link in a text. A link to a page of the site is written without the language (`/learn/verbs`) and
 * gets the language of the visitor here; any other link is left as it is.
 */
const props = defineProps<{
  href?: string
  target?: string
}>()

const localePath = useLocalePath()

/** Set for a link to a page of the site. */
const internal = computed(() => (props.href?.startsWith('/') && !props.href.startsWith('//') ? localePath(props.href) : undefined))
</script>

<template>
  <ULink
    :to="internal ?? href"
    :target="target"
    class="font-medium text-highlighted underline"
  >
    <slot />
  </ULink>
</template>
