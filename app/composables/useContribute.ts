import type { Collections } from '@nuxt/content'

/** The collections that hold the page about contributing, one per language. */
type ContributeCollection = Extract<keyof Collections, `contribute_${string}`>

/** A part of the page about contributing: the introduction, the file map or the guidelines. */
export type ContributePart = Collections[ContributeCollection]

/**
 * The parts of the page about contributing, by slug. A part that is not translated into the language of
 * the visitor comes from the next language in the chain, so the guidelines are always complete.
 */
export function useContributeParts() {
  const { locale } = useI18n()
  const { contributeLocales } = useRuntimeConfig().public

  return useAsyncData(() => `contribute-${locale.value}`, async () => {
    const bySlug: Record<string, ContributePart> = {}
    for (const code of contentChain(locale.value, contributeLocales)) {
      for (const part of await queryCollection(`contribute_${code}` as ContributeCollection).all()) bySlug[part.slug] ??= part
    }
    return bySlug
  }, { default: () => ({} as Record<string, ContributePart>) })
}
