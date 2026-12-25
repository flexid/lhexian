/**
 * Marks the document once the page is interactive, with `data-hydrated="true"` on the root element.
 * The end-to-end tests wait for this mark before they type or click, so they never race the hydration.
 */
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook('app:suspense:resolve', () => {
    document.documentElement.dataset.hydrated = 'true'
  })
})
