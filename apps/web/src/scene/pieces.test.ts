import type { MouldId } from '@foundry/chain'
import { Box3, Euler, Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { shelves, slots } from '@/shelf/slots'
import { createPieceGeometry, shelfPose, THICKNESS } from './pieces'

const RING: MouldId = 0
const COIN: MouldId = 1
const KEY: MouldId = 2
const BUST: MouldId = 3

const footprint = (mould: MouldId) => {
  const { body } = createPieceGeometry(mould)
  body.computeBoundingBox()
  return body.boundingBox!.getSize(new Vector3())
}

describe('pieces', () => {
  // SVG units at 0.8 mm each, lying face up with the artwork's height along z.
  it.each<[MouldId, number, number]>([
    [RING, 270, 270],
    [KEY, 128, 384],
    [BUST, 240, 320],
  ])('casts mould %i at the coin scale of the on-chain art', (mould, width, height) => {
    const size = footprint(mould)
    expect(size.x).toBeCloseTo(width * 0.0008, 3)
    expect(size.z).toBeCloseTo(height * 0.0008, 3)
    expect(size.y).toBeCloseTo(THICKNESS, 5)
  })

  it('leaves the hole in the ring open', () => {
    const { face } = createPieceGeometry(RING)
    const position = face.getAttribute('position')
    let inner = Infinity
    for (let i = 0; i < position.count; i++) {
      inner = Math.min(inner, Math.hypot(position.getX(i), position.getZ(i)))
    }
    expect(inner).toBeCloseTo(89 * 0.0008, 3)
  })

  it.each<MouldId>([RING, COIN, KEY, BUST])('stands mould %i on the board in its slot', (mould) => {
    const { body } = createPieceGeometry(mould)
    for (const tokenId of [1n, 14n, 50n]) {
      const pose = shelfPose(tokenId, mould)
      const placed = body
        .clone()
        .applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(pose.tilt, 0, 0)))
        .applyMatrix4(new Matrix4().makeTranslation(pose.x, pose.y, pose.z))
      const box = new Box3().setFromBufferAttribute(placed.getAttribute('position') as never)
      const row = shelves.findIndex((s) => Math.abs(slots[Number(tokenId) - 1]!.y - s.top) < 0.3)
      expect(box.min.y).toBeCloseTo(shelves[row]!.top, 3)
    }
  })
})
