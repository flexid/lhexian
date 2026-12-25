<script setup lang="ts">
/**
 * A table in a lesson. On a narrow screen a wide table scrolls sideways inside its own frame; the frame
 * can take the focus, so the keyboard can scroll it too.
 */
</script>

<template>
  <div
    class="my-5 overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary"
    tabindex="0"
  >
    <table class="w-full border-collapse">
      <slot />
    </table>
  </div>
</template>
