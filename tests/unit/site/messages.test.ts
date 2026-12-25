import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fallbackLocale, interfaceLocales } from '../../../i18n/locales.ts'

/** Messages that only some languages have: the translation of the brand line, which English does not need. */
const OPTIONAL = ['site.brandLineLocal']

/** Every message of a file, by its path of keys. */
function messagesOf(file: string): Map<string, string> {
  const messages = new Map<string, string>()
  const walk = (value: unknown, path: string) => {
    if (typeof value === 'string') messages.set(path, value)
    else for (const [key, child] of Object.entries(value as object)) walk(child, path ? `${path}.${key}` : key)
  }
  walk(JSON.parse(readFileSync(new URL(`../../../i18n/locales/${file}`, import.meta.url), 'utf8')), '')
  return messages
}

/** The placeholders of a message, sorted: a translation may move them, not rename or drop them. */
const placeholders = (message: string) => [...message.matchAll(/\{[^}]*\}/g)].map(match => match[0]).sort()
/** The number of plural forms of a message. */
const forms = (message: string) => message.split(' | ').length

const reference = messagesOf(`${fallbackLocale}.json`)
const translations = interfaceLocales.filter(locale => locale.code !== fallbackLocale)

describe('the interface languages', () => {
  it('are listed in alphabetical order of their code, with a name and a message file each', () => {
    const codes = interfaceLocales.map(locale => locale.code)
    expect(codes).toEqual([...codes].sort())
    expect(codes).toContain(fallbackLocale)
    for (const locale of interfaceLocales) {
      expect(String(locale.name).length, locale.code).toBeGreaterThan(1)
      expect(messagesOf(String(locale.file)).size, locale.code).toBeGreaterThan(0)
    }
  })

  it('have more than one translation', () => {
    expect(translations.length).toBeGreaterThan(1)
  })
})

describe.each(translations.map(locale => [locale.code, String(locale.file)] as const))('the messages in %s', (_code, file) => {
  const messages = messagesOf(file)

  it('are the same messages as the English ones, in the same order', () => {
    const own = [...messages.keys()].filter(key => !OPTIONAL.includes(key))
    expect(own).toEqual([...reference.keys()])
  })

  it('keep every placeholder and every plural form', () => {
    for (const [key, message] of messages) {
      if (!reference.has(key)) continue
      expect(placeholders(message), key).toEqual(placeholders(reference.get(key)!))
      expect(forms(message), key).toBe(forms(reference.get(key)!))
    }
  })

  it('leave no message empty and use no character the message format reserves', () => {
    for (const [key, message] of messages) {
      expect(message.trim(), key).not.toBe('')
      expect(message, key).not.toMatch(/[@$]/)
    }
  })
})
