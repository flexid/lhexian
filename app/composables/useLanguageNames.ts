import { LHEXIAN_CODE } from '~~/i18n/locales'

/**
 * Names of languages in the interface language, taken from the browser's own data (Intl.DisplayNames),
 * so no list of language names has to be translated and maintained.
 */
export function useLanguageNames() {
  const { t } = useI18n()
  const formats = useFormatLocale()
  const names = computed(() => {
    try {
      return new Intl.DisplayNames([formats.value], { type: 'language' })
    }
    catch {
      return undefined
    }
  })

  /** The name of a language, with a capital, or its code when the name is unknown. */
  function languageName(code: string): string {
    // No platform knows Lhexian; the interface texts do.
    if (code === LHEXIAN_CODE) return t('site.languageName')
    const name = names.value?.of(code) ?? code
    return name.charAt(0).toUpperCase() + name.slice(1)
  }

  /** The codes sorted alphabetically by the name the visitor sees. */
  function sortByName<T extends string>(codes: readonly T[]): T[] {
    return [...codes].sort((a, b) => languageName(a).localeCompare(languageName(b), formats.value))
  }

  return { languageName, sortByName }
}
