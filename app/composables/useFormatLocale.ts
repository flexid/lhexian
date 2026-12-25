import { formatLocale } from '~~/i18n/locales'

/**
 * The language whose conventions format numbers and dates on this page: the interface language, or for the
 * site in Lhexian the fallback language. Passing an unknown code to the platform would make the server and
 * the browser each fall back to a language of their own.
 */
export function useFormatLocale() {
  const { locale } = useI18n()
  return computed(() => formatLocale(locale.value))
}
