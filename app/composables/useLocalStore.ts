/** Every key the site writes in the browser starts with this. */
const PREFIX = 'lhexian:'

/** The keys that are already kept in step with the browser. */
const connected = new Set<string>()

/**
 * A value that is kept in the browser of the visitor, and nowhere else: no account, no server.
 *
 * While pages are generated, and until the page is ready in the browser, the value is the fallback, so the
 * generated page and the first render agree. `ready` turns true once the stored value has been read.
 */
export function useLocalStore<T>(key: string, fallback: () => T): { state: Ref<T>, ready: Ref<boolean> } {
  const state = useState<T>(`store:${key}`, fallback)
  const ready = useState(`store-ready:${key}`, () => false)

  if (import.meta.client && !connected.has(key)) {
    connected.add(key)
    const name = PREFIX + key

    const read = () => {
      try {
        const stored = localStorage.getItem(name)
        if (stored !== null) state.value = JSON.parse(stored) as T
      }
      catch {
        // Storage that is blocked or broken leaves the fallback in place.
      }
    }

    onNuxtReady(() => {
      read()
      ready.value = true
      // Outlive the component that asked first: the value is shared by the whole site.
      effectScope(true).run(() => {
        watch(state, (value) => {
          try {
            localStorage.setItem(name, JSON.stringify(value))
          }
          catch {
            // A full or blocked storage loses the change, nothing else.
          }
        }, { deep: true })
      })
      // Another tab changed the value.
      window.addEventListener('storage', (event) => {
        if (event.key === name) read()
      })
    })
  }

  return { state, ready }
}
