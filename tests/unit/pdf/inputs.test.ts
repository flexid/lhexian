import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { hashInputs } from '../../../tools/pdf/inputs.ts'

const root = mkdtempSync(join(tmpdir(), 'lhx-inputs-'))
mkdirSync(join(root, 'a/deep'), { recursive: true })
writeFileSync(join(root, 'a/one.txt'), 'one')
writeFileSync(join(root, 'a/deep/two.txt'), 'two')
writeFileSync(join(root, 'b.txt'), 'b')

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('the fingerprint of the inputs', () => {
  it('stays the same when nothing changes', () => {
    expect(hashInputs(root, ['a', 'b.txt'])).toBe(hashInputs(root, ['a', 'b.txt']))
  })

  it('changes with the content of a file, however deep', () => {
    const before = hashInputs(root, ['a'])
    writeFileSync(join(root, 'a/deep/two.txt'), 'three')
    expect(hashInputs(root, ['a'])).not.toBe(before)
  })

  it('changes with a value that is not a file', () => {
    expect(hashInputs(root, ['a'], { extra: ['1'] })).not.toBe(hashInputs(root, ['a'], { extra: ['2'] }))
  })

  it('leaves out what the build writes itself', () => {
    const before = hashInputs(root, ['a'], { ignore: ['a/one.txt'] })
    writeFileSync(join(root, 'a/one.txt'), 'changed')
    expect(hashInputs(root, ['a'], { ignore: ['a/one.txt'] })).toBe(before)
  })

  it('skips a path that does not exist', () => {
    expect(hashInputs(root, ['a', 'missing'])).toBe(hashInputs(root, ['a']))
  })
})
