/** The last write to the address by any field; the next one waits for it. */
let writing: Promise<unknown> = Promise.resolve()

/**
 * A text field whose value lives in the URL, so a result can be shared and survives a reload.
 * A default value leaves the URL clean.
 *
 * The pages are generated ahead of time without a query. While the browser takes over such a page the field
 * holds what the generated page showed; the value from the URL follows once the page is mounted.
 */
export function useQueryField(name: string, fallback: string): Ref<string> {
  const route = useRoute()
  const router = useRouter()
  const nuxtApp = useNuxtApp()
  const read = () => (typeof route.query[name] === 'string' ? route.query[name] as string : fallback)

  /** What the generated page was rendered with. */
  const rendered = useState(`query-field:${route.path}:${name}`, read)
  const field = ref(nuxtApp.isHydrating ? rendered.value : read())

  onMounted(() => {
    if (read() !== field.value) field.value = read()
  })
  watch(field, (value) => {
    // One after the other: two fields that change together would each write the address without the other.
    writing = writing.then(() => {
      const others = Object.fromEntries(Object.entries(router.currentRoute.value.query).filter(([key]) => key !== name))
      return router.replace({ query: value === fallback ? others : { ...others, [name]: value } })
    }).catch(() => undefined)
  })
  // A link to the same page with another value arrives through the URL.
  watch(() => route.query[name], () => {
    if (read() !== field.value) field.value = read()
  })
  return field
}
