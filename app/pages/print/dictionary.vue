<script setup lang="ts">
/**
 * The pages in front of the dictionary: the cover, how to read an entry, and the numbers, sources and
 * licences. The entries themselves are far too many for a browser; `pnpm build:pdf` draws them directly
 * and puts these pages in front. `?first=` sets the number of the first sheet.
 */
definePageMeta({ layout: 'print' })

const route = useRoute()
const formats = useFormatLocale()
const lexicon = useLexicon()
const [{ data: pages }, { data: entries }] = await Promise.all([
  usePrintPages(),
  useAsyncData('dictionary-entries', async () => (await lexicon.index()).stats.entries),
])

const cover = computed(() => pages.value['dictionary-cover'])
const chapters = computed(() => [pages.value['dictionary-guide'], pages.value['dictionary-sources']].filter(page => page !== undefined))
if (!cover.value) {
  throw createError({ statusCode: 404, statusMessage: 'No dictionary to print', fatal: true })
}

const firstPage = computed(() => Number(route.query.first) || 1)
/** A text of these pages may say how many headwords there are: `{entries}`. */
const counted = (text?: string) => text?.replace('{entries}', (entries.value ?? 0).toLocaleString(formats.value))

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
        :description="counted(cover.description)"
        :greeting="cover.greeting"
      />
    </section>

    <section
      v-for="chapter in chapters"
      :key="chapter.slug"
      data-sheet="start"
      :data-name="chapter.slug"
    >
      <PrintChapterHead
        :title="chapter.title"
        :description="counted(chapter.description)"
      />
      <ContentRenderer
        :value="chapter"
        data-flatten
      />
    </section>
  </PrintSheets>
</template>
