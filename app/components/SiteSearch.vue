<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'
import type { SearchHit } from '#shared/lexicon/search'

/**
 * The search field that is within reach on every page: a button in the header that opens a search palette.
 * It searches Lhexian and the visitor's language at the same time. No dictionary data is loaded before
 * the visitor types.
 */
const { t } = useI18n()
const localePath = useLocalePath()

const open = ref(false)
const term = ref('')
const language = useDefaultSearchLanguage()
const { hits, forms, pending, failed } = useLexiconSearch(term, language, 12)

interface HitItem extends CommandPaletteItem {
  hit?: SearchHit
}

/** Closes the palette and goes to a page, given without its language prefix. */
async function go(path: string, query: Record<string, string> = {}) {
  open.value = false
  await navigateTo({ path: localePath(path), query })
}

const groups = computed<CommandPaletteGroup<HitItem>[]>(() => {
  const text = term.value.trim()
  if (text === '') return []
  return [
    {
      // The base words of an inflected form come first: drikkamos leads to drikken.
      id: 'forms',
      label: t('search.baseWords'),
      items: forms.value.flatMap(reading => reading.headwords.map(headword => ({
        label: reading.lemma,
        suffix: `${headword.nl} · ${t('search.baseOf', { form: text })}`,
        onSelect: () => go(wordPath(headword.nl)),
      }))),
    },
    {
      id: 'words',
      label: t('search.results'),
      items: hits.value.map(hit => ({
        label: hit.lhx,
        suffix: hit.via === 'nl' || hit.via === 'lhx' ? hit.nl : `${hit.matched} · ${hit.nl}`,
        hit,
        onSelect: () => go(wordPath(hit.nl)),
      })),
    },
    {
      id: 'more',
      items: [{
        label: t('search.allResults', { query: text }),
        icon: 'i-lucide-arrow-right',
        onSelect: () => go('/dictionary', { q: text }),
      }],
    },
  ].filter(group => group.items.length > 0)
})

defineShortcuts({
  '/': () => { open.value = true },
  'meta_k': () => { open.value = !open.value },
})

// Start with an empty field each time the palette opens.
watch(open, (isOpen) => {
  if (isOpen) term.value = ''
})
</script>

<template>
  <UModal
    v-model:open="open"
    :title="t('search.title')"
    :description="t('search.hint')"
  >
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-search"
      :aria-label="t('search.open')"
    >
      <span class="hidden md:inline">{{ t('search.open') }}</span>
      <UKbd
        class="hidden xl:inline-flex"
        value="/"
      />
    </UButton>

    <template #content>
      <UCommandPalette
        v-model:search-term="term"
        :groups="groups"
        :loading="pending"
        :placeholder="t('search.placeholder')"
        ignore-filter
        close
        class="h-96"
        @update:open="open = $event"
      >
        <template #item-label="{ item }">
          <template v-if="item.hit">
            <LhxText>{{ item.label }}</LhxText>
            <span class="ms-3 text-muted">{{ item.suffix }}</span>
          </template>
          <span v-else>{{ item.label }}</span>
        </template>
        <template #empty>
          <p class="px-4 py-6 text-center text-sm text-muted">
            {{ failed ? t('search.failed') : term.trim() === '' ? t('search.hint') : pending ? t('search.searching') : t('search.nothing', { query: term.trim() }) }}
          </p>
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>
