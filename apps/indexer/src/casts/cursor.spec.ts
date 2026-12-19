import { describe, expect, it } from 'vitest'
import { decodeCursor, encodeCursor } from './casts.service'

describe('cursor', () => {
  it('round trips token ids', () => {
    for (const id of [1n, 50n, 2n ** 200n]) expect(decodeCursor(encodeCursor(id))).toBe(id)
  })

  it('rejects anything that is not a token id', () => {
    expect(decodeCursor('not-a-cursor')).toBeNull()
    expect(decodeCursor(Buffer.from('-1').toString('base64url'))).toBeNull()
    expect(decodeCursor('')).toBeNull()
  })
})
