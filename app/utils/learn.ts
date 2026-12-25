/** The lesson that tells the story of Lhexia. It has a page of its own. */
export const STORY_SLUG = 'welcome'

/** The lesson that is made to be printed. */
export const CHEAT_SHEET_SLUG = 'cheat-sheet'

/** The path of a lesson, without the language prefix. */
export function lessonPath(slug: string): string {
  return slug === STORY_SLUG ? '/story' : `/learn/${slug}`
}
