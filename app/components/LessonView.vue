<script setup lang="ts">
/**
 * One lesson of the manual: the title, the text, a way to mark it as done and the lessons before and after.
 * A lesson that is not translated yet is shown in another language, and says so.
 */
const props = defineProps<{
  slug: string
}>()

const { t, locale } = useI18n()
const localePath = useLocalePath()
const { repoUrl } = useRuntimeConfig().public
const { languageName } = useLanguageNames()
const progress = useProgress()

const [{ data: lesson }, { data: lessons }] = await Promise.all([useLesson(() => props.slug), useLessons()])

if (!lesson.value) {
  throw createError({ statusCode: 404, statusMessage: 'Lesson not found', fatal: true })
}

const isStory = computed(() => props.slug === STORY_SLUG)
const isCheatSheet = computed(() => props.slug === CHEAT_SHEET_SLUG)
const exercises = computed(() => LESSON_EXERCISES[props.slug])
/** Set when the lesson is written in another language than the page. */
const lessonLang = computed(() => (lesson.value && lesson.value.lang !== locale.value ? lesson.value.lang : undefined))

const position = computed(() => lessons.value.findIndex(item => item.slug === props.slug))
const previous = computed(() => lessons.value[position.value - 1])
const next = computed(() => lessons.value[position.value + 1])

useHead({ title: () => lesson.value?.title })
useSeoMeta({ description: () => lesson.value?.description })

function print() {
  window.print()
}
</script>

<template>
  <UContainer
    v-if="lesson"
    class="py-10 sm:py-14"
    :class="isCheatSheet ? 'max-w-5xl' : 'max-w-3xl'"
  >
    <UBreadcrumb
      class="print:hidden"
      :items="[{ label: t('nav.learn'), to: localePath('/learn') }, { label: lesson.title }]"
    />

    <header
      class="mt-6 flex items-center gap-5"
      :lang="lessonLang"
    >
      <span
        v-if="lesson.chapter"
        class="border-r-2 border-inverted pr-5 font-serif text-6xl font-black leading-none text-gold-600 dark:text-gold-400 sm:text-7xl"
        aria-hidden="true"
      >{{ lesson.chapter }}</span>
      <div>
        <p
          v-if="lesson.chapter"
          class="label-caps text-secondary"
          :lang="locale"
        >
          {{ t('learn.chapter', { number: lesson.chapter }) }}
        </p>
        <h1 class="text-4xl sm:text-5xl">
          {{ lesson.title }}
        </h1>
      </div>
    </header>
    <p
      v-if="!isStory"
      class="mt-5 text-lg text-toned"
      :lang="lessonLang"
    >
      {{ lesson.description }}
    </p>

    <p
      v-if="lessonLang"
      class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3 print:hidden"
    >
      {{ t('learn.notTranslated', { language: languageName(locale), shown: languageName(lesson.lang) }) }}
      <ULink
        :to="`${repoUrl}/tree/main/content`"
        target="_blank"
        class="font-medium text-highlighted underline"
      >
        {{ t('learn.helpTranslate') }}
      </ULink>
    </p>

    <UButton
      v-if="isCheatSheet"
      class="mt-6 print:hidden"
      color="neutral"
      variant="outline"
      icon="i-lucide-printer"
      :label="t('learn.print')"
      @click="print"
    />

    <WarningGate :active="Boolean(lesson.warning)">
      <ContentRenderer
        :value="lesson"
        class="lesson mt-8"
        :class="isCheatSheet ? 'lesson-compact' : ''"
        :lang="lessonLang"
      />
      <LessonExercises
        v-if="exercises"
        :plan="exercises"
        :slug="slug"
      />
    </WarningGate>

    <footer class="mt-12 print:hidden">
      <div
        v-if="!isStory"
        class="flex flex-wrap items-center gap-3 border-t border-default pt-6"
      >
        <UButton
          :color="progress.isDone(slug) ? 'success' : 'primary'"
          :variant="progress.isDone(slug) ? 'soft' : 'solid'"
          :icon="progress.isDone(slug) ? 'i-lucide-check' : 'i-lucide-circle'"
          :label="progress.isDone(slug) ? t('learn.done') : t('learn.markDone')"
          :aria-pressed="progress.isDone(slug)"
          :disabled="!progress.ready.value"
          @click="progress.toggle(slug)"
        />
        <span class="text-sm text-muted">{{ t('learn.progressNote') }}</span>
      </div>

      <nav
        class="mt-6 grid gap-4 sm:grid-cols-2"
        :aria-label="t('learn.otherLessons')"
      >
        <NuxtLink
          v-if="previous"
          :to="localePath(lessonPath(previous.slug))"
          class="flex flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented"
        >
          <span class="label-caps text-muted">{{ t('learn.previous') }}</span>
          <span
            class="mt-1 font-serif text-xl font-bold text-highlighted"
            :lang="previous.lang !== locale ? previous.lang : undefined"
          >{{ previous.title }}</span>
        </NuxtLink>
        <NuxtLink
          v-if="next"
          :to="localePath(lessonPath(next.slug))"
          class="flex flex-col border-t-4 border-inverted bg-elevated px-5 py-4 text-right hover:bg-accented sm:col-start-2"
        >
          <span class="label-caps text-muted">{{ t('learn.next') }}</span>
          <span
            class="mt-1 font-serif text-xl font-bold text-highlighted"
            :lang="next.lang !== locale ? next.lang : undefined"
          >{{ next.title }}</span>
        </NuxtLink>
      </nav>
    </footer>
  </UContainer>
</template>
