import { SHELF } from '@/scene/layout'

export const COIN = { radius: 0.16, thickness: 0.03 } as const
export const CAPACITY = 50
/** How far a shelved coin leans back onto its rail, in radians. */
export const LEAN = 0.12
export const BOARD = 0.04
export const DEPTH = 0.42
export const RAIL = { height: 0.2, size: 0.016 } as const
export const LIP = { height: 0.012, size: 0.01 } as const

const ROWS = [13, 13, 12, 12] as const
const MARGIN = 0.2

export interface Pose {
  x: number
  y: number
  z: number
  /** Rotation about x for a coin whose stamped face starts pointing up. */
  tilt: number
}

const sinL = Math.sin(LEAN)
const cosL = Math.cos(LEAN)
const half = COIN.thickness / 2

// A coin standing on its rim and leaning back: its lowest rim point sits on the board and its back
// face meets the rail, which is set so the rail lands on the front of the back posts.
const above = half * sinL + COIN.radius * cosL
const contactZ = SHELF.z - 0.125
const centreZ = contactZ + half * cosL - COIN.radius * sinL
const railFaceZ = (() => {
  const y = RAIL.height - above
  const along = (-half * sinL - y) / cosL
  return centreZ - half * cosL + along * sinL
})()

const tops = [...SHELF.heights].reverse().map((h) => h + BOARD / 2)

export const shelves = tops.map((top) => ({
  top,
  rail: { y: top + RAIL.height, z: railFaceZ - RAIL.size / 2 },
  lip: { y: top + LIP.height / 2, z: contactZ + LIP.size / 2 + 0.004 },
}))

export const slots: Pose[] = ROWS.flatMap((count, row) => {
  const from = SHELF.from + MARGIN
  const step = (SHELF.to - SHELF.from - MARGIN * 2) / (count - 1)
  return Array.from({ length: count }, (_, i) => ({
    x: from + step * i,
    y: tops[row]! + above,
    z: centreZ,
    tilt: Math.PI / 2 - LEAN,
  }))
})

export function slotOf(tokenId: bigint): number {
  return Number((tokenId - 1n) % BigInt(CAPACITY))
}

/**
 * The slot pose for a piece that stands `reach` metres from its centre to the end it rests on. Slots
 * are laid out for the coin; a shorter piece drops and slides back so it still meets board and rail.
 */
export function poseFor(slot: Pose, reach: number): Pose {
  const d = reach - COIN.radius
  return { ...slot, y: slot.y + d * cosL, z: slot.z - d * sinL }
}
