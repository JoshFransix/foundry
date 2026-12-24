import { type MouldId, type MouldKey, mouldById } from '@foundry/chain'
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
  /** Round pieces roll on a cylinder collider of radius reach; the rest get this box. */
  round: boolean
  /** Half extents of a box collider in piece space: stamped face up, length along z. */
  collider: [number, number, number]
}

// Boxes around each shape in CastArt.sol.
const ART: Record<MouldKey, ArtBox> = {
  ring: { x: 165, y: 115, width: 270, height: 270 },
  coin: { x: 100, y: 90, width: 400, height: 400 },
  key: { x: 236, y: 76, width: 128, height: 384 },
  bust: { x: 180, y: 90, width: 240, height: 320 },
}

function spec(key: MouldKey, round: boolean): PieceSpec {
  const art = ART[key]
  const half = [(art.width / 2) * UNIT, (art.height / 2) * UNIT] as const
  return { art, reach: half[1], round, collider: [half[0], THICKNESS / 2, half[1]] }
}

const SPECS: Record<MouldKey, PieceSpec> = {
  ring: spec('ring', true),
  coin: spec('coin', true),
  key: spec('key', false),
  bust: spec('bust', false),
}

export const pieceSpec = (mould: MouldId): PieceSpec => SPECS[mouldById(mould).key]

/** Where a token's piece stands on the shelf. */
export const shelfPose = (tokenId: bigint, mould: MouldId): Pose =>
  poseFor(slots[slotOf(tokenId)]!, pieceSpec(mould).reach)

type Point = [number, number]
type Cubic = readonly [Point, Point, Point, Point]

// SVG space to shape space, centred on the art box. Shape y is flipped so that, once the shape is
// laid face up, the top of the artwork points away from the camera like the coin's stamp does.
function toShape(art: ArtBox) {
  const cx = art.x + art.width / 2
  const cy = art.y + art.height / 2
  return (x: number, y: number): Point => [(x - cx) * UNIT, -(y - cy) * UNIT]
}

function cubicAt([p0, p1, p2, p3]: Cubic, t: number): Point {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ]
}

/** Parameter where a curve with x rising along it crosses x. */
function cubicAtX(curve: Cubic, x: number): number {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2
    if (cubicAt(curve, mid)[0] < x) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

function ringShape(): Shape {
  const shape = new Shape()
  shape.absarc(0, 0, 135 * UNIT, 0, Math.PI * 2, false)
  const hole = new Path()
  hole.absarc(0, 0, 89 * UNIT, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  return shape
}

function keyShape(): Shape {
  const point = toShape(ART.key)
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

// One outline around the head, neck, shoulders and plinth. The SVG draws them as separate shapes
// with hairline gaps, which a single casting cannot have, so the plinth is joined to the shoulders.
function bustShape(): Shape {
  const point = toShape(ART.bust)
  const head = { x: 300, y: 160, rx: 58, ry: 70 }
  const neck = 24
  const left: Cubic = [
    [180, 380],
    [180, 308],
    [230, 268],
    [300, 262],
  ]
  const right: Cubic = [
    [300, 262],
    [370, 268],
    [420, 308],
    [420, 380],
  ]
  const chin = head.y + head.ry * Math.sqrt(1 - (neck / head.rx) ** 2)
  const tl = cubicAtX(left, head.x - neck)
  const tr = cubicAtX(right, head.x + neck)
  const steps = 14

  const shape = new Shape()
  shape.moveTo(...point(220, 410))
  shape.lineTo(...point(380, 410))
  shape.lineTo(...point(380, 380))
  for (let i = 0; i <= steps; i++)
    shape.lineTo(...point(...cubicAt(right, 1 - (i / steps) * (1 - tr))))
  shape.lineTo(...point(head.x + neck, chin))

  const [cx, cy] = point(head.x, head.y)
  const angle = ([x, y]: Point) =>
    Math.atan2((y - cy) / (head.ry * UNIT), (x - cx) / (head.rx * UNIT))
  shape.absellipse(
    cx,
    cy,
    head.rx * UNIT,
    head.ry * UNIT,
    angle(point(head.x + neck, chin)),
    angle(point(head.x - neck, chin)),
    false,
  )

  for (let i = 0; i <= steps; i++) shape.lineTo(...point(...cubicAt(left, tl - (i / steps) * tl)))
  shape.lineTo(...point(220, 380))
  shape.closePath()
  return shape
}

const SHAPES: Record<Exclude<MouldKey, 'coin'>, () => Shape> = {
  ring: ringShape,
  key: keyShape,
  bust: bustShape,
}

/** Face-up geometry centred on the origin, with UVs spanning the piece's art box. */
export function createPieceGeometry(mould: MouldId): {
  body: BufferGeometry
  face: BufferGeometry
} {
  const key = mouldById(mould).key
  if (key === 'coin') {
    const face = new CircleGeometry(0.16, 40)
    face.rotateX(-Math.PI / 2)
    return { body: new CylinderGeometry(0.16, 0.16, THICKNESS, 40), face }
  }

  const shape = SHAPES[key]()
  const body = new ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: false,
    curveSegments: 24,
  })
  body.rotateX(-Math.PI / 2)
  body.translate(0, -THICKNESS / 2, 0)

  const face = new ShapeGeometry(shape, 24)
  const position = face.getAttribute('position')
  const uv = face.getAttribute('uv')
  const halfW = (ART[key].width / 2) * UNIT
  const halfH = (ART[key].height / 2) * UNIT
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + halfW) / (halfW * 2), (position.getY(i) + halfH) / (halfH * 2))
  }
  face.rotateX(-Math.PI / 2)
  return { body, face }
}
