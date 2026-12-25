<script setup lang="ts">
/** The contents of the manual: every lesson after the two that introduce it. */
const { data: lessons } = await useLessons()
const localePath = useLocalePath()
// In a PDF a lesson is a page number away, not a link.
const printing = usePrinting()
const NuxtLink = resolveComponent('NuxtLink')

const listed = computed(() => lessons.value.filter(lesson => lesson.chapter || lesson.order > 2))
</script>

<template>
  <ol class="my-6">
    <li
      v-for="lesson in listed"
      :key="lesson.slug"
      class="border-b border-default"
    >
      <component
        :is="printing ? 'div' : NuxtLink"
        :to="printing ? undefined : localePath(lessonPath(lesson.slug))"
        class="grid items-baseline gap-x-3"
        :class="printing ? 'grid-cols-[2.5rem_1fr_auto] py-0.5' : 'grid-cols-[2.5rem_1fr] py-2 hover:bg-elevated'"
      >
        <span
          class="text-right font-serif text-2xl font-black text-gold-600 dark:text-gold-400"
          aria-hidden="true"
        >{{ lesson.chapter ?? '·' }}</span>
        <span>
          <span class="font-serif text-lg font-bold text-highlighted">{{ lesson.title }}</span>
          <span
            v-if="!printing"
            class="block text-sm text-toned"
          >{{ lesson.description }}</span>
        </span>
        <!-- Filled in with the number of the sheet the lesson starts on, once the sheets are laid out. -->
        <span
          v-if="printing"
          class="font-bold tabular-nums text-highlighted"
          :data-page-of="lesson.slug"
        />
      </component>
    </li>
  </ol>
</template>
