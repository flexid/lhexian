<script setup lang="ts">
/** The contents of the manual: every lesson after the two that introduce it. */
const { data: lessons } = await useLessons()
const localePath = useLocalePath()

const listed = computed(() => lessons.value.filter(lesson => lesson.chapter || lesson.order > 2))
</script>

<template>
  <ol class="my-6">
    <li
      v-for="lesson in listed"
      :key="lesson.slug"
      class="border-b border-default"
    >
      <NuxtLink
        :to="localePath(lessonPath(lesson.slug))"
        class="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-3 py-2 hover:bg-elevated"
      >
        <span
          class="text-right font-serif text-2xl font-black text-gold-600 dark:text-gold-400"
          aria-hidden="true"
        >{{ lesson.chapter ?? '·' }}</span>
        <span>
          <span class="font-serif text-lg font-bold text-highlighted">{{ lesson.title }}</span>
          <span class="block text-sm text-toned">{{ lesson.description }}</span>
        </span>
      </NuxtLink>
    </li>
  </ol>
</template>
