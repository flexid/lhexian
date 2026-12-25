<script setup lang="ts">
/** Two columns of running text side by side, as on a printed page. On a narrow screen they stack. */
</script>

<template>
  <div
    class="my-6 grid gap-x-10 gap-y-6 sm:grid-cols-2"
    data-keep
  >
    <div class="columns-side">
      <slot name="left" />
    </div>
    <div class="columns-side">
      <slot name="right" />
    </div>
  </div>
</template>

<style scoped>
.columns-side > :deep(:first-child) {
  margin-top: 0;
}

.columns-side > :deep(:last-child) {
  margin-bottom: 0;
}
</style>
