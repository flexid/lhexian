import type { Collections } from '@nuxt/content'

/** The collections that hold the pages about the site itself, one per language. */
type AboutCollection = Extract<keyof Collections, `about_${string}`>

export type AboutPage = Collections[AboutCollection]

/**
 * A page about the site itself (licences, privacy, contact), by slug. A page that is not translated into
 * the language of the visitor comes from the next language in the chain.
 */
export function useAboutPage(slug: MaybeRefOrGetter<string>) {
  const { locale } = useI18n()
  const { aboutLocales } = useRuntimeConfig().public

  return useAsyncData(() => `about-${locale.value}-${toValue(slug)}`, async () => {
    for (const code of contentChain(locale.value, aboutLocales)) {
      const page = await queryCollection(`about_${code}` as AboutCollection).where('slug', '=', toValue(slug)).first()
      if (page) return page
    }
    return null
  })
}
