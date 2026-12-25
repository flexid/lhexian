import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { createGrammar, readRules } from '../../../packages/lhx/src/index.ts'
import { createLexicon } from '../../../shared/lexicon/search.ts'
import { createTranslator } from '../../../shared/translator/translate.ts'
import type { TranslateOptions, Translator } from '../../../shared/translator/translate.ts'

const root = join(import.meta.dirname, '../../..')
const readYaml = <T>(path: string) => parse(readFileSync(join(root, path), 'utf8')) as T
const grammar = createGrammar(readRules(readYaml('language/grammar/rules.yaml')))

let translator: Translator

beforeAll(() => {
  // The real dictionary: the build is skipped when the language files did not change.
  execFileSync('node', ['scripts/build-lexicon.ts'], { cwd: root, stdio: 'ignore' })
  const directory = join(root, 'public/_lexicon')
  const lexicon = createLexicon(async (file) => {
    const content = readFileSync(join(directory, file), 'utf8')
    return file.endsWith('.json') ? JSON.parse(content) : content
  })
  const phrasebook = readYaml<{ phrases: { nl: string, lhx: string }[] }[]>('language/phrases/phrasebook.yaml')
  translator = createTranslator(lexicon, grammar, phrasebook.flatMap(group => group.phrases))
}, 120_000)

const say = async (text: string, options?: TranslateOptions) => (await translator.translate(text, options)).text

/** The subject is left out where the ending of the verb says who does it. */
const DROP = { dropSubject: true }

// Dutch sentences of the manual, with the Lhexian the manual gives for them.
const MANUAL: [string, string, TranslateOptions?][] = [
  ['Ik drink koffie.', 'Kofe drikko.', DROP],
  ['Wij willen wijn.', 'Vinyo kwilyamos.', DROP],
  ['Zij houden van muziek.', 'Elyos muzika amane.'],
  ['Hij heeft een hond.', 'Hen un hondero havar.'],
  ['Gisteren werkte ik veel.', 'Alyer jo veul traverkade.'],
  ['Morgen zullen zij naar de stad gaan.', 'Morganya elyos stadadentil va vagen.'],
  ['Het bier werd door de vriend gedronken.', 'Pjørlen dirlenpor se drikkade.'],
  ['Ik wil koffie drinken.', 'Jo kofe drikken kwilyo.'],
  ['Je moet niet gaan.', 'Du inta vagen debas.'],
  ['Mogen we binnenkomen?', '¿Nos entren podamos, noy.'],
  ['Gisteren dronk ik veel.', 'Alyer jo veul drikkade.'],
  ['Ik ben alles vergeten.', 'Jo zhoom ha vergidido.'],
  ['Laten we naar de kroeg gaan!', '¡Krogalentil vagenpifp.'],
  ['Het bier is koud.', 'Pjørlen frikil.'],
  ['Het bier was koud.', 'Pjørlen frikil dade.'],
  ['Ik werk niet.', 'Jo inta traverko.'],
  ['Het bier is niet koud.', 'Pjørlen inta frikil.'],
  ['Ik werk helemaal niet.', 'Jo inta traverko sprut.'],
  ['Wil je koffie?', '¿Du kofe kwilyas, noy.'],
  ['Wat drink je?', '¿Kwa drikkas.', DROP],
  ['Waar is de trein?', '¿Kwar treynen.'],
  ['Waarom lach je?', '¿Porkwa risakas.', DROP],
  ['Er is bier.', 'Hay pjør.'],
  ['Er is geen bier.', 'Inta hay pjør.'],
  ['Morgen is er bier.', 'Morganya hay pjør.'],
  ['Ik ga niet, omdat ik moe ben.', 'Inta vago, porke jo musado.', DROP],
  ['We wachten tot je komt.', 'Nos esperamos, tilke du kommas.'],
  ['Hoewel hij moe is, werkt hij.', 'Aunke hen musado, hen traverkar.'],
  ['Hij is even groot als ik.', 'Hen tan grandot komo jo.'],
  ['De wijn is minder duur dan het bier.', 'Vinyolen menos duro ke pjørlen.'],
  ['De wijn is duurder dan het bier.', 'Vinyolen mas duro ke pjørlen.'],
  ['Ik weet dat je komt.', 'Jo sabeto, ke du kommas.'],
  ['Hij zegt dat er bier is.', 'Hen desirar, ke hay pjør.'],
  ['Ik weet niet waar hij woont.', 'Jo inta sabeto, kwar hen vonirar.'],
  ['Het huis is van mij.', 'Husalen meyne.'],
  ['vrienden', 'diros'],
  ['de vrienden', 'dirosen'],
  ['huizen', 'husas'],
  ['deze huizen', 'husasin'],
  ['mijn huis', 'meyn husa'],
  ['het glas van de vriend', 'badjorlen dirlen'],
  ['een groot huis', 'un grandot husa'],
  ['het grote huis', 'grandot husalen'],
  ['de kleine kinderen', 'kleynyo kinyosen'],
]

describe('translate: the sentences of the manual', () => {
  it.each(MANUAL)('%s → %s', async (nl, lhx, options) => {
    expect(await say(nl, options)).toBe(lhx)
  })
})

describe('translate: what the rules give', () => {
  it('keeps the subject unless asked to leave it out', async () => {
    expect(await say('Ik drink koffie.')).toBe('Jo kofe drikko.')
    expect(await say('Wat drink je?')).toBe('¿Kwa du drikkas.')
  })

  it('keeps a subject that the ending does not show', async () => {
    expect(await say('Hij drinkt koffie.', DROP)).toBe('Hen kofe drikkar.')
    expect(await say('Ik dronk koffie.', DROP)).toBe('Jo kofe drikkade.')
  })

  it('puts the helper of a tense directly before the verb', async () => {
    expect(await say('Als ik geld had, zou ik een huis kopen.')).toBe('Alsi jo geldero havade, jo un husa vade kompren.')
    expect(await say('Jij hebt alles gedronken.')).toBe('Du zhoom ha drikkado.')
    expect(await say('Wij hadden veel gewerkt.')).toBe('Nos veul hade traverkado.')
  })

  it('reads one or several from the verb', async () => {
    expect(await say('Zij drinkt wijn.')).toBe('Hen vinyo drikkar.')
    expect(await say('Zij drinken wijn.')).toBe('Elyos vinyo drikkane.')
    expect(await say('De vrienden drinken bier.')).toBe('Dirosen pjør drikkane.')
  })

  it('glues what stands before a word in Dutch behind it', async () => {
    expect(await say('Ik geef dit boek aan jou.')).toBe('Jo libokin dutil daro.')
    expect(await say('Ik werk met de vrienden in het huis.')).toBe('Jo dirosenkon husalenken traverko.')
  })

  it('starts a command with the verb', async () => {
    expect(await say('Drink water!')).toBe('¡Drikk vagva.')
    expect(await say('Drink niet!')).toBe('¡Inta drikk.')
  })

  it('reads a comparison', async () => {
    expect(await say('Hij is ouder dan ik.')).toBe('Hen mas oldjo ke jo.')
    expect(await say('Ik heb een grotere hond.')).toBe('Jo un mas grandot hondero havo.')
  })

  it('tells a word that points from a word that opens a clause', async () => {
    expect(await say('Ik zie dat huis.')).toBe('Jo husalan vero.')
    expect(await say('Dit is mijn vriend.')).toBe('Estin meyn dir.')
    expect(await say('Ik denk dat hij niet komt.')).toBe('Jo penko, ke hen inta kommar.')
  })

  it('tells whose from who', async () => {
    expect(await say('Ik drink je koffie.')).toBe('Jo deyn kofe drikko.')
    expect(await say('Zijn hond drinkt water.')).toBe('Heyn hondero vagva drikkar.')
    expect(await say('Wij zijn vrienden.')).toBe('Nos diros.')
    expect(await say('Hij wast zich.')).toBe('Hen se tvassar.')
  })

  it('lets a greeting stand on its own', async () => {
    expect(await say('Hallo, hoe gaat het met je?')).toBe('¿Hoy, kwomo hen dukon vagar.')
  })

  it('writes a number in words', async () => {
    expect(await say('Ik heb 21 vrienden.')).toBe('Jo tvostiez-eno diros havo.')
  })

  it('translates every sentence of a text', async () => {
    expect(await say('Ja. Ik ben alles vergeten.')).toBe('Sja. Jo zhoom ha vergidido.')
  })
})

describe('translate: what it shows besides the sentence', () => {
  it('takes a whole phrase of the phrasebook as it stands', async () => {
    const translation = await translator.translate('Hoe gaat het?')
    expect(translation.text).toBe('¿Kwomo stas.')
    expect(translation.sentences[0]!.phrase).toBe(true)
    expect(await say('tot morgen!')).toBe('¡Morganyatil.')
  })

  it('lists what it did not find and leaves it in the sentence', async () => {
    const translation = await translator.translate('Ik drink blorptsap.')
    expect(translation.missing).toEqual(['blorptsap'])
    expect(translation.text).toBe('Jo [blorptsap] drikko.')
  })

  it('says which Dutch words every piece stands for', async () => {
    const [sentence] = (await translator.translate('Morgen zullen zij naar de stad gaan.')).sentences
    expect(sentence!.pieces.map(piece => `${piece.text} ← ${piece.source.join(' ')}`)).toEqual([
      'morganya ← Morgen',
      'elyos ← zij',
      'stadadentil ← naar de stad',
      'va vagen ← zullen gaan',
    ])
    expect(sentence!.pieces.find(piece => piece.text === 'stadadentil')!.headword).toBe('stad')
  })

  it('gives the other readings of a word', async () => {
    const [sentence] = (await translator.translate('Ik werk voor de vriend.')).sentences
    const piece = sentence!.pieces.find(candidate => candidate.source.includes('voor'))!
    expect(piece.text).toBe('dirlenpor')
    expect(piece.alternatives.map(alternative => alternative.lhx)).toContain('-ante')
  })

  it('says which Dutch words it left out and why', async () => {
    const [sentence] = (await translator.translate('Het bier is koud.')).sentences
    expect(sentence!.leftOut).toEqual(['is'])
    expect(sentence!.notes).toEqual(expect.arrayContaining(['copula', 'article']))
  })

  it('keeps a name as it is', async () => {
    const translation = await translator.translate('Ik werk met Mateo.')
    expect(translation.text).toBe('Jo Mateokon traverko.')
    expect(translation.missing).toEqual([])
  })

  it('returns nothing for an empty text', async () => {
    expect(await translator.translate('  ')).toEqual({ text: '', sentences: [], missing: [] })
  })
})
