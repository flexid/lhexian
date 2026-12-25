/**
 * Names of languages in the interface language, taken from the browser's own data (Intl.DisplayNames),
 * so no list of language names has to be translated and maintained.
 */
export function useLanguageNames() {
  const { locale } = useI18n()
  const names = computed(() => {
    try {
      return new Intl.DisplayNames([locale.value], { type: 'language' })
    }
    catch {
      return undefined
    }
  })

  /** The name of a language, with a capital, or its code when the name is unknown. */
  function languageName(code: string): string {
    const name = names.value?.of(code) ?? code
    return name.charAt(0).toUpperCase() + name.slice(1)
  }

  /** The codes sorted alphabetically by the name the visitor sees. */
  function sortByName<T extends string>(codes: readonly T[]): T[] {
    return [...codes].sort((a, b) => languageName(a).localeCompare(languageName(b), locale.value))
  }

  return { languageName, sortByName }
}
