import { Vector3 } from 'three'
import { SLOT } from '@/scene/layout'
import { castSheets, type CastSheetKey } from '@/theatre/cast'

interface Point {
  x: number
  y: number
  z: number
}

/**
 * What the scene reads every frame while a cast plays. Whichever sheet is current writes the props it
 * animates; the rest keep the value the previous sheet left, which is how the sheets hand over.
 */
export const rig = {
  current: null as CastSheetKey | null,
  /** The cast camera takes over from the walk while this is set. */
  directing: false,
  camera: { position: new Vector3(), target: new Vector3(), fov: 36 },
  tilt: 0,
  flow: 0,
  fill: 0,
  heat: 1,
  crack: 0,
  ram: 0,
  reveal: 0,
  piece: new Vector3(SLOT.x, SLOT.y - 0.015, SLOT.z),
  turn: 0,
}

export function resetRig() {
  rig.tilt = 0
  rig.flow = 0
  rig.fill = 0
  rig.heat = 1
  rig.crack = 0
  rig.ram = 0
  rig.reveal = 0
  rig.piece.set(SLOT.x, SLOT.y - 0.015, SLOT.z)
  rig.turn = 0
}

const copy = (to: Vector3, from: Point) => to.set(from.x, from.y, from.z)

export function syncRig() {
  if (!rig.current) return
  const values = Object.fromEntries(
    Object.entries(castSheets[rig.current].objects).map(([name, object]) => [name, object.value]),
  ) as Record<string, Record<string, unknown>>

  const { camera, crucible, stream, metal, piece, press, stamp } = values
  if (camera) {
    copy(rig.camera.position, camera.position as Point)
    copy(rig.camera.target, camera.target as Point)
    rig.camera.fov = camera.fov as number
  }
  if (crucible) rig.tilt = crucible.tilt as number
  if (stream) rig.flow = stream.flow as number
  if (metal) {
    if (metal.fill !== undefined) rig.fill = metal.fill as number
    if (metal.heat !== undefined) rig.heat = metal.heat as number
    if (metal.crack !== undefined) rig.crack = metal.crack as number
  }
  if (piece) {
    copy(rig.piece, piece.position as Point)
    rig.turn = piece.turn as number
  }
  if (press) rig.ram = press.ram as number
  if (stamp) rig.reveal = stamp.reveal as number
}
