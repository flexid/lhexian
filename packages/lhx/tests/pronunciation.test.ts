import { describe, expect, it } from 'vitest'
import { grammar, readText, readYamlFile } from './helpers.ts'

describe('pronounce', () => {
  it('follows the three steps for the stress', () => {
    // 1. -pifp always takes it.
    expect(grammar.pronounce('konavenpifp').respelling).toBe('ko-na-ven-PIFP')
    // 2. Otherwise a doubled vowel takes it.
    expect(grammar.pronounce('tamien').respelling).toBe('ta-MIEN')
    expect(grammar.pronounce('pjørlenkeers').respelling).toBe('pjeur-len-KEERS')
    // 3. Otherwise the syllable before the last.
    expect(grammar.pronounce('badjor').respelling).toBe('BA-djor')
    expect(grammar.pronounce('badjorlen').respelling).toBe('ba-DJOR-len')
  })

  it.each([
    ['pjør', 'pjeur'],
    ['sprut', 'sproet'],
    ['grandot', 'GRAN-dot'],
    ['dir', 'dir'],
    ['vagva', 'VAG-va'],
    ['zhoom', 'zjoom'],
    ['alyer', 'AL-jer'],
    ['banyo', 'BAN-jo'],
    ['deyne', 'DEI-ne'],
    ['aduy', 'A-doej'],
    ['modre', 'MO-dre'],
    ['nessesitamos', 'nes-se-sie-TA-mos'],
    ['pelikastrum', 'pe-lie-KAS-troem'],
    ['nafkenzif', 'naf-KEN-zif'],
    ['brueno', 'broe-EE-no'],
    ['Lhexian', 'lhek-SI-an'],
    ['hoy', 'hoi'],
    ['alsjevor', 'al-SJE-vor'],
    ['morganyatil', 'mor-gan-JA-til'],
    ['marzeelenken', 'mar-ZEE-len-ken'],
  ])('respells %s as %s', (word, respelling) => {
    expect(grammar.pronounce(word).respelling).toBe(respelling)
  })

  it('leaves a word of one syllable in small letters', () => {
    expect(grammar.pronounce('nak').respelling).toBe('nak')
    expect(grammar.pronounce('nak').stress).toBe(0)
  })

  it('splits a word into syllables and says which one is stressed', () => {
    const result = grammar.pronounce('badjorlen')
    expect(result.syllables).toEqual(['ba', 'djor', 'len'])
    expect(result.stress).toBe(1)
  })

  it('writes the long è before r', () => {
    expect(grammar.pronounce('eirbizzem').respelling).toBe('èr-BIZ-zem')
    expect(grammar.pronounce('eirbizzem').ipa).toBe('ɛːr.ˈbɪz.zɛm')
  })

  it.each([
    ['pjør', 'pjør'],
    ['nak', 'nɑk'],
    ['kaso', 'ˈkaː.soː'],
    ['badjor', 'ˈbaː.dʒɔr'],
    ['zhoom', 'ʒoːm'],
    ['grandot', 'ˈɡrɑn.dɔt'],
    ['vagva', 'ˈʋɑɡ.ʋaː'],
    ['modre', 'ˈmoː.drə'],
    ['deyne', 'ˈdɛi.nə'],
    ['aduy', 'ˈaː.duj'],
    ['banyo', 'ˈbɑ.ɲoː'],
    ['alyer', 'ˈɑl.jɛr'],
    ['kwek', 'kʋɛk'],
    ['hoy', 'hɔj'],
    ['sjal', 'ʃɑl'],
    ['tje', 'tʃə'],
  ])('gives an approximate IPA for %s: %s', (word, ipa) => {
    expect(grammar.pronounce(word).ipa).toBe(ipa)
  })

  it('reads every word of a phrase and keeps the punctuation out', () => {
    expect(grammar.respell('¿Kwomo stas.')).toBe('KWO-mo stas')
    expect(grammar.respell('Dankas muko.')).toBe('DAN-kas MOE-ko')
    expect(grammar.respell('tvostiez-eno')).toBe('tvos-TIEZ EE-no')
  })
})

interface Respelled { lhx: string, pron_nl: string }

/** Every hand-written respelling in the phrasebook and the slang file. */
function handWritten(): Respelled[] {
  const found: Respelled[] = []
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(walk)
    if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>
      if (typeof record.lhx === 'string' && typeof record.pron_nl === 'string') found.push({ lhx: record.lhx, pron_nl: record.pron_nl })
      Object.values(record).forEach(walk)
    }
  }
  walk(readYamlFile('language/phrases/phrasebook.yaml'))
  walk(readYamlFile('language/lexicon/slang.yaml'))
  return found
}

const words = (text: string) => text.split(/[^\p{L}-]+/u).filter(word => /\p{L}/u.test(word))

describe('the hand-written respellings', () => {
  it('differ from the rules only in the places we know about', () => {
    const differences = new Map<string, { word: string, written: string, rules: string }>()
    for (const { lhx, pron_nl } of handWritten()) {
      const spoken = words(lhx)
      const written = words(pron_nl)
      // A respelling that skips words cannot be lined up word by word: look for each written word instead.
      const byRules = spoken.map(word => grammar.pronounce(word).respelling)
      written.forEach((respelling, index) => {
        if (spoken.length === written.length) {
          if (byRules[index] !== respelling) differences.set(spoken[index]!.toLowerCase(), { word: spoken[index]!.toLowerCase(), written: respelling, rules: byRules[index]! })
        }
        else if (!byRules.includes(respelling)) {
          differences.set(respelling, { word: '?', written: respelling, rules: '?' })
        }
      })
    }
    const known = JSON.parse(readText('tests/fixtures/pronunciation-known-differences.json')) as unknown[]
    expect([...differences.values()].sort((a, b) => a.written.localeCompare(b.written))).toEqual(known)
  })
})
