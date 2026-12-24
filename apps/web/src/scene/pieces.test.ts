import type { MouldId } from '@foundry/chain'
import { Box3, Euler, Matrix4, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { shelves, slots } from '@/shelf/slots'
import { createPieceGeometry, shelfPose, THICKNESS } from './pieces'

const COIN: MouldId = 1
const KEY: MouldId = 2

describe('pieces', () => {
  it('casts the key at the coin scale of the on-chain art', () => {
    const { body } = createPieceGeometry(KEY)
    body.computeBoundingBox()
    const size = body.boundingBox!.getSize(new Vector3())
    // 128 by 384 SVG units at 0.8 mm each, lying face up with its length along z.
    expect(size.x).toBeCloseTo(0.1024, 3)
    expect(size.z).toBeCloseTo(0.3072, 3)
    expect(size.y).toBeCloseTo(THICKNESS, 5)
  })

  it.each<MouldId>([COIN, KEY])('stands mould %i on the board in its slot', (mould) => {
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
