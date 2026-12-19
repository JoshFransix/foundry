import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { glyphs, textWidth } from './glyphs.js'
import { shortAddress } from './format.js'

const solidity = readFileSync(
  new URL('../../contracts/src/lib/Glyphs.sol', import.meta.url),
  'utf8',
)

describe('glyphs', () => {
  it('matches the contract table', () => {
    const onChain = Object.fromEntries(
      [...solidity.matchAll(/if \(c == "(.)"\) return "([^"]+)";/g)].map(([, c, d]) => [c, d]),
    )
    expect(onChain).toEqual(glyphs)
  })

  it('covers every character a stamp can contain', () => {
    const text = `#1234567890 ${shortAddress('0xabcdefABCDEF0000000000000000000000000000')}`
    for (const char of text.replace(/ /g, '')) expect(glyphs[char]).toBeDefined()
  })

  it('measures like the contract', () => {
    expect(textWidth(0)).toBe(0)
    expect(textWidth(2)).toBe(15)
    expect(textWidth(13)).toBe(114)
  })
})
