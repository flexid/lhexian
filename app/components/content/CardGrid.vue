<script setup lang="ts">
/** Lays cards out side by side: `::card-grid{columns="3"}`. On a narrow screen they stack. */
withDefaults(defineProps<{
  columns?: string | number
}>(), {
  columns: 2,
})
</script>

<template>
  <div
    class="card-grid my-6 grid gap-4"
    :class="Number(columns) >= 3 ? 'sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3' : 'sm:grid-cols-2'"
  >
    <slot />
  </div>
</template>

<style scoped>
/* Inside a grid the gap spaces the cards. */
.card-grid :deep(.lesson-card) {
  margin-top: 0;
}
</style>
