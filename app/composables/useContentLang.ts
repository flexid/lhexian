/**
 * The phrases, the expressions and the regional words carry their meaning in Dutch only. On a page in
 * another language that text is marked as Dutch, so a screen reader reads it as such.
 */
export function useDutchLang(): ComputedRef<'nl' | undefined> {
  const { locale } = useI18n()
  return computed(() => (locale.value === 'nl' ? undefined : 'nl'))
}
