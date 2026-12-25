/** Which lessons the visitor has marked as done, with the day they did. Kept in the browser only. */
export function useProgress() {
  const { state, ready } = useLocalStore<Record<string, string>>('progress', () => ({}))

  const isDone = (slug: string): boolean => slug in state.value

  function toggle(slug: string) {
    if (isDone(slug)) state.value = Object.fromEntries(Object.entries(state.value).filter(([key]) => key !== slug))
    else state.value = { ...state.value, [slug]: new Date().toISOString().slice(0, 10) }
  }

  return { ready, isDone, toggle }
}
