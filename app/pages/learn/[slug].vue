<script setup lang="ts">
/** A lesson of the manual. The story of Lhexia is a lesson too, but lives on a page of its own. */
const route = useRoute()
const localePath = useLocalePath()

const slug = computed(() => String(route.params.slug))

if (slug.value === STORY_SLUG) {
  await navigateTo(localePath(lessonPath(STORY_SLUG)), { redirectCode: 301 })
}
</script>

<template>
  <LessonView
    :key="slug"
    :slug="slug"
  />
</template>
