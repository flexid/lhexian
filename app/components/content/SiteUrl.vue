<script setup lang="ts">
/** The address of the site, as a link: `:site-url`. Read from the configuration, never written out. */
const { siteUrl } = useRuntimeConfig().public
</script>

<template>
  <a
    :href="siteUrl"
    class="font-medium text-highlighted underline"
  >{{ siteUrl.replace(/^https?:\/\//, '') }}</a>
</template>
