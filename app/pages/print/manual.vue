<script setup lang="ts">
/**
 * The manual as a book: the cover, every lesson, the word list and the colophon, on A4 sheets.
 * `pnpm build:pdf` prints this page; `?first=` sets the number of the first sheet.
 */
definePageMeta({ layout: 'print' })

const route = useRoute()
const [{ data: lessons }, { data: pages }] = await Promise.all([useManual(), usePrintPages()])

const cover = computed(() => pages.value['manual-cover'])
const wordList = computed(() => pages.value['word-list'])
const colophon = computed(() => pages.value.colophon)
if (!cover.value || lessons.value.length === 0) {
  throw createError({ statusCode: 404, statusMessage: 'No manual to print', fatal: true })
}

const firstPage = computed(() => Number(route.query.first) || 1)

useHead({ title: () => cover.value?.title })
</script>

<template>
  <PrintSheets
    v-if="cover"
    :title="cover.title"
    :licence="cover.licence"
    :first-page="firstPage"
  >
    <section
      data-sheet="cover"
      data-name="cover"
    >
      <PrintCover
        :kicker="cover.kicker"
        :title="cover.title"
        :description="cover.description"
        :greeting="cover.greeting"
      />
    </section>

    <section
      v-for="lesson in lessons"
      :key="lesson.slug"
      data-sheet="start"
      :data-name="lesson.slug"
    >
      <PrintChapterHead
        :title="lesson.title"
        :description="lesson.slug === STORY_SLUG ? undefined : lesson.description"
        :chapter="lesson.chapter"
      />
      <ContentRenderer
        :value="lesson"
        data-flatten
      />
    </section>

    <section
      v-if="wordList"
      data-sheet="start"
      data-name="word-list"
    >
      <PrintChapterHead
        :title="wordList.title"
        :description="wordList.description"
      />
      <ContentRenderer
        :value="wordList"
        data-flatten
      />
    </section>

    <section
      v-if="colophon"
      data-sheet="continue"
      data-name="colophon"
    >
      <div
        class="colophon"
        data-keep
      >
        <p class="label-caps text-secondary">
          {{ colophon.title }}
        </p>
        <ContentRenderer :value="colophon" />
      </div>
    </section>
  </PrintSheets>
</template>

<style scoped>
.colophon {
  margin-top: 8mm;
  border-top: 1.2pt solid var(--color-ink-900);
  padding-top: 3mm;
  font-size: 8.5pt;
  color: var(--color-ink-500);
}
</style>
