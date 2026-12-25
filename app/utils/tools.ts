/** The tools of the site, in the order of the overview. The id is the key of their texts. */
export const TOOLS = [
  { id: 'conjugator', path: '/tools/conjugator', icon: 'i-lucide-table' },
  { id: 'nounBuilder', path: '/tools/noun-builder', icon: 'i-lucide-link' },
  { id: 'sentenceBuilder', path: '/tools/sentence-builder', icon: 'i-lucide-list-ordered' },
  { id: 'numbers', path: '/tools/numbers', icon: 'i-lucide-hash' },
  { id: 'analyser', path: '/tools/analyser', icon: 'i-lucide-split' },
  { id: 'pronunciation', path: '/tools/pronunciation', icon: 'i-lucide-audio-lines' },
  { id: 'translator', path: '/tools/translator', icon: 'i-lucide-languages' },
] as const

export type ToolId = typeof TOOLS[number]['id']
