import type { NavigationMenuItem } from '@nuxt/ui'

/** The main menu, shared by the header and the mobile menu. */
export function useMainNavigation(): ComputedRef<NavigationMenuItem[]> {
  const { t } = useI18n()
  const route = useRoute()
  const localePath = useLocalePath()

  /** A menu item that is marked active on its own page and on every page below it. */
  const item = (label: string, path: string, alsoActiveBelow: string[] = []): NavigationMenuItem => {
    const to = localePath(path)
    return {
      label,
      to,
      active: [path, ...alsoActiveBelow].some(prefix => route.path.startsWith(localePath(prefix))),
    }
  }

  return computed(() => [
    item(t('nav.learn'), '/learn'),
    item(t('nav.dictionary'), '/dictionary', ['/word']),
    item(t('nav.phrasebook'), '/phrasebook'),
    item(t('nav.tools'), '/tools'),
    item(t('nav.story'), '/story'),
    item(t('nav.contribute'), '/contribute'),
  ])
}
