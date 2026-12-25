<script setup lang="ts">
/** The course: the two lessons that introduce it, the thirteen chapters and what lies beyond them. */
const { t, locale } = useI18n()
const localePath = useLocalePath()
const { repoUrl } = useRuntimeConfig().public
const { languageName } = useLanguageNames()
const progress = useProgress()

const { data: lessons } = await useLessons()

const chapters = computed(() => lessons.value.filter(lesson => lesson.chapter))
const introduction = computed(() => lessons.value.filter(lesson => !lesson.chapter && lesson.order < (chapters.value[0]?.order ?? 0)))
const extras = computed(() => lessons.value.filter(lesson => !lesson.chapter && lesson.order > (chapters.value.at(-1)?.order ?? 0)))
const chaptersDone = computed(() => chapters.value.filter(lesson => progress.isDone(lesson.slug)).length)

/** The language the lessons are shown in when they have no translation yet. */
const shownIn = computed(() => lessons.value.find(lesson => lesson.lang !== locale.value)?.lang)
/** Set on a title that is written in another language than the page. */
const langOf = (lang: string) => (lang !== locale.value ? lang : undefined)

useHead({ title: () => t('learn.title') })
useSeoMeta({ description: () => t('learn.description') })
</script>

<template>
  <UContainer class="max-w-3xl py-10 sm:py-14">
    <p class="label-caps text-secondary">
      {{ t('learn.kicker') }}
    </p>
    <h1 class="mt-2 text-4xl sm:text-5xl">
      {{ t('learn.title') }}
    </h1>
    <p class="mt-4 text-lg text-toned">
      {{ t('learn.lead') }}
    </p>

    <p
      v-if="shownIn"
      class="mt-6 border-l-4 border-gold-500 bg-elevated px-5 py-3"
    >
      {{ t('learn.notTranslated', { language: languageName(locale), shown: languageName(shownIn) }) }}
      <ULink
        :to="`${repoUrl}/tree/main/content`"
        target="_blank"
        class="font-medium text-highlighted underline"
      >
        {{ t('learn.helpTranslate') }}
      </ULink>
    </p>

    <WordOfTheDay class="mt-8" />

    <section aria-labelledby="learn-start">
      <h2
        id="learn-start"
        class="mt-12 text-2xl"
      >
        {{ t('learn.start') }}
      </h2>
      <ul class="mt-4 grid gap-4 sm:grid-cols-2">
        <li
          v-for="lesson in introduction"
          :key="lesson.slug"
        >
          <NuxtLink
            :to="localePath(lessonPath(lesson.slug))"
            class="flex h-full flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented"
            :lang="langOf(lesson.lang)"
          >
            <span class="font-serif text-xl font-bold text-highlighted">{{ lesson.title }}</span>
            <span class="mt-1 text-sm text-toned">{{ lesson.description }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section aria-labelledby="learn-course">
      <div class="mt-12 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2
          id="learn-course"
          class="text-2xl"
        >
          {{ t('learn.course') }}
        </h2>
        <p
          v-if="progress.ready.value"
          class="text-sm text-muted"
          data-testid="course-progress"
        >
          {{ t('learn.progress', { done: chaptersDone, total: chapters.length }) }}
        </p>
      </div>
      <ol class="mt-4 border-t border-inverted">
        <li
          v-for="lesson in chapters"
          :key="lesson.slug"
          class="border-b border-default"
        >
          <NuxtLink
            :to="localePath(lessonPath(lesson.slug))"
            class="grid grid-cols-[3rem_1fr_auto] items-center gap-x-4 px-1 py-3 hover:bg-elevated"
          >
            <span
              class="text-right font-serif text-4xl font-black leading-none text-gold-600 dark:text-gold-400"
              aria-hidden="true"
            >{{ lesson.chapter }}</span>
            <span :lang="langOf(lesson.lang)">
              <span class="font-serif text-xl font-bold text-highlighted">{{ lesson.title }}</span>
              <span class="block text-sm text-toned">{{ lesson.description }}</span>
            </span>
            <UIcon
              v-if="progress.isDone(lesson.slug)"
              name="i-lucide-check"
              class="size-6 text-success"
              :aria-label="t('learn.done')"
            />
          </NuxtLink>
        </li>
      </ol>
    </section>

    <section aria-labelledby="learn-extras">
      <h2
        id="learn-extras"
        class="mt-12 text-2xl"
      >
        {{ t('learn.extras') }}
      </h2>
      <ul class="mt-4 grid gap-4 sm:grid-cols-2">
        <li
          v-for="lesson in extras"
          :key="lesson.slug"
        >
          <NuxtLink
            :to="localePath(lessonPath(lesson.slug))"
            class="flex h-full flex-col border-t-4 bg-elevated px-5 py-4 hover:bg-accented"
            :class="lesson.warning ? 'border-ember-500' : 'border-inverted'"
          >
            <span
              v-if="lesson.warning"
              class="label-caps text-secondary"
            >{{ t('learn.rude') }}</span>
            <span
              class="font-serif text-xl font-bold text-highlighted"
              :lang="langOf(lesson.lang)"
            >{{ lesson.title }}</span>
            <span
              class="mt-1 text-sm text-toned"
              :lang="langOf(lesson.lang)"
            >{{ lesson.description }}</span>
          </NuxtLink>
        </li>
        <li>
          <NuxtLink
            :to="localePath('/flashcards')"
            class="flex h-full flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented"
          >
            <span class="font-serif text-xl font-bold text-highlighted">{{ t('flashcards.title') }}</span>
            <span class="mt-1 text-sm text-toned">{{ t('flashcards.description') }}</span>
          </NuxtLink>
        </li>
        <li>
          <NuxtLink
            :to="localePath('/downloads')"
            class="flex h-full flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented"
          >
            <span class="font-serif text-xl font-bold text-highlighted">{{ t('downloads.title') }}</span>
            <span class="mt-1 text-sm text-toned">{{ t('downloads.description') }}</span>
          </NuxtLink>
        </li>
        <li>
          <NuxtLink
            :to="localePath('/phrasebook')"
            class="flex h-full flex-col border-t-4 border-inverted bg-elevated px-5 py-4 hover:bg-accented"
          >
            <span class="font-serif text-xl font-bold text-highlighted">{{ t('phrasebook.title') }}</span>
            <span class="mt-1 text-sm text-toned">{{ t('phrasebook.description') }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </UContainer>
</template>
