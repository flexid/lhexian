/**
 * The title and the description of a page, for the tab, for a search engine and for a link that is shared.
 * A shared link shows the title of the page itself; the name of the site travels with it in a tag of its own.
 */
export function usePageHead(title: () => string | undefined, description: () => string | undefined) {
  useHead({ title })
  useSeoMeta({ description, ogTitle: title, ogDescription: description })
}
