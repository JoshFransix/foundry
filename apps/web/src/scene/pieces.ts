import { type MouldId, mouldById } from '@foundry/chain'
import {
  type BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  ShapeGeometry,
} from 'three'
import { type Pose, poseFor, slotOf, slots } from '@/shelf/slots'

export const THICKNESS = 0.03
// The on-chain coin is a 200 unit radius; the 3D coin is 0.16 m, so one SVG unit is 0.8 mm.
const UNIT = 0.16 / 200

/** Where a piece sits in its on-chain SVG, which is also the area its stamp texture covers. */
export interface ArtBox {
  x: number
  y: number
  width: number
  height: number
}

export interface PieceSpec {
  art: ArtBox
  /** Distance from the centre to the end the piece stands on, in metres. */
  reach: number
  /** Half extents of a box collider in piece space: stamped face up, length along z. */
  collider: [number, number, number]
}

const COIN_ART: ArtBox = { x: 100, y: 90, width: 400, height: 400 }
// Bow circle at (300, 140) r 64 over the shaft path in CastArt.sol, which runs down to y 460.
const KEY_ART: ArtBox = { x: 236, y: 76, width: 128, height: 384 }

const SPECS: Record<'coin' | 'key', PieceSpec> = {
  coin: { art: COIN_ART, reach: 0.16, collider: [0.16, THICKNESS / 2, 0.16] },
  key: {
    art: KEY_ART,
    reach: (KEY_ART.height / 2) * UNIT,
    collider: [64 * UNIT, THICKNESS / 2, (KEY_ART.height / 2) * UNIT],
  },
}

const keyOf = (mould: MouldId): 'coin' | 'key' => (mouldById(mould).key === 'key' ? 'key' : 'coin')

export const pieceSpec = (mould: MouldId): PieceSpec => SPECS[keyOf(mould)]

/** Where a token's piece stands on the shelf. */
export const shelfPose = (tokenId: bigint, mould: MouldId): Pose =>
  poseFor(slots[slotOf(tokenId)]!, pieceSpec(mould).reach)

// SVG space to shape space, centred on the art box. Shape y is flipped so that, once the shape is
// laid face up, the top of the artwork points away from the camera like the coin's stamp does.
function point(x: number, y: number): [number, number] {
  const cx = KEY_ART.x + KEY_ART.width / 2
  const cy = KEY_ART.y + KEY_ART.height / 2
  return [(x - cx) * UNIT, -(y - cy) * UNIT]
}

function keyShape(): Shape {
  const bow = { x: 300, y: 140, r: 64 }
  const meet = bow.y + Math.sqrt(bow.r ** 2 - 14 ** 2)
  const shape = new Shape()
  shape.moveTo(...point(314, meet))
  for (const [x, y] of [
    [314, 390],
    [358, 390],
    [358, 416],
    [314, 416],
    [314, 434],
    [344, 434],
    [344, 460],
    [286, 460],
    [286, meet],
  ] as const) {
    shape.lineTo(...point(x, y))
  }
  const [cx, cy] = point(bow.x, bow.y)
  const [lx, ly] = point(286, meet)
  const [rx, ry] = point(314, meet)
  shape.absarc(
    cx,
    cy,
    bow.r * UNIT,
    Math.atan2(ly - cy, lx - cx),
    Math.atan2(ry - cy, rx - cx),
    true,
  )

  const hole = new Path()
  hole.absarc(cx, cy, 24 * UNIT, 0, Math.PI * 2, false)
  shape.holes.push(hole)
  return shape
}

/** Face-up geometry centred on the origin, with UVs spanning the piece's art box. */
export function createPieceGeometry(mould: MouldId): {
  body: BufferGeometry
  face: BufferGeometry
} {
  if (keyOf(mould) === 'coin') {
    const face = new CircleGeometry(0.16, 40)
    face.rotateX(-Math.PI / 2)
    return { body: new CylinderGeometry(0.16, 0.16, THICKNESS, 40), face }
  }

  const shape = keyShape()
  const body = new ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: false,
    curveSegments: 20,
  })
  body.rotateX(-Math.PI / 2)
  body.translate(0, -THICKNESS / 2, 0)

  const face = new ShapeGeometry(shape, 20)
  const position = face.getAttribute('position')
  const uv = face.getAttribute('uv')
  const halfW = (KEY_ART.width / 2) * UNIT
  const halfH = (KEY_ART.height / 2) * UNIT
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + halfW) / (halfW * 2), (position.getY(i) + halfH) / (halfH * 2))
  }
  face.rotateX(-Math.PI / 2)
  return { body, face }
}
