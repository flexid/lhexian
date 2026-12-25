import type { SearchHit } from '#shared/lexicon/search'
import { SEARCH_LANGUAGES } from '#shared/lexicon/types'
import type { SearchLanguage } from '#shared/lexicon/types'

/** Wait this long after the last keystroke before searching. */
const DEBOUNCE_MS = 120

/**
 * The language a visitor searches in by default: the interface language when the dictionary has lookup words
 * for it, English otherwise.
 */
export function useDefaultSearchLanguage(): ComputedRef<SearchLanguage> {
  const { locale } = useI18n()
  return computed(() => (SEARCH_LANGUAGES as readonly string[]).includes(locale.value) ? locale.value as SearchLanguage : 'en')
}

/**
 * Reactive dictionary search. Quick results (exact and "starts with") arrive first; when they are few,
 * a deeper search for "contains" and near matches follows on its own.
 */
export function useLexiconSearch(query: Ref<string>, language: Ref<SearchLanguage>, limit = 30) {
  const lexicon = useLexicon()
  const hits = shallowRef<SearchHit[]>([])
  /** True while any search for the current query is running. */
  const pending = ref(false)
  /** True when loading the dictionary failed (for example, the visitor is offline). */
  const failed = ref(false)

  let run = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  async function search() {
    const current = ++run
    const text = query.value.trim()
    failed.value = false
    if (text === '') {
      hits.value = []
      pending.value = false
      return
    }
    pending.value = true
    try {
      const quick = await lexicon.search(text, { language: language.value, limit })
      if (current !== run) return
      hits.value = quick.hits
      if (quick.canGoDeeper) {
        const deep = await lexicon.search(text, { language: language.value, limit, deep: true })
        if (current !== run) return
        hits.value = deep.hits
      }
    }
    catch {
      if (current !== run) return
      failed.value = true
    }
    if (current === run) pending.value = false
  }

  if (import.meta.client) {
    watch([query, language], () => {
      clearTimeout(timer)
      pending.value = query.value.trim() !== ''
      timer = setTimeout(search, DEBOUNCE_MS)
    }, { immediate: true })
    onScopeDispose(() => clearTimeout(timer))
  }

  return { hits, pending, failed }
}
