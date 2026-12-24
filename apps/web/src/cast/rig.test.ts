import { val } from '@theatre/core'
import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { CRUCIBLE, SLOT } from '@/scene/layout'
import { LEAN, slots } from '@/shelf/slots'
import { crack, crackSheet, shelve, shelveSheet } from '@/theatre/cast'
import { project } from '@/theatre/project'
import { resetRig, rig, syncRig } from './rig'

const at = (position: number) => {
  shelveSheet.sequence.position = position
  syncRig()
}

describe('shelve landing', () => {
  it('flies the piece onto its slot and cools it on the way', async () => {
    await project.ready
    const length = val(shelveSheet.sequence.pointer.length)
    at(length)
    const end = new Vector3().copy(shelve.piece.value.position as Vector3)
    const slot = slots[0]!

    resetRig()
    rig.current = 'shelve'
    rig.landing = new Vector3(slot.x, slot.y, slot.z).sub(end)
    rig.landingHeat = 0.8

    at(0)
    expect(rig.lean).toBe(0)
    expect(rig.heat).toBeCloseTo(0.8)

    at(length / 2)
    expect(rig.piece.z).toBeGreaterThan(end.z + rig.landing.z / 2)

    at(length)
    expect(rig.piece.x).toBeCloseTo(slot.x)
    expect(rig.piece.y).toBeCloseTo(slot.y)
    expect(rig.piece.z).toBeCloseTo(slot.z)
    expect(rig.lean).toBeCloseTo(LEAN)
    expect(rig.heat).toBe(0)
  })
})

describe('crack camera', () => {
  it('eases in from wherever the camera was when the cast failed', async () => {
    await project.ready
    const s = crackSheet.sequence
    s.position = 0
    const start = new Vector3().copy(crack.camera.value.position as Vector3)
    const from = new Vector3(-3.3, 1.85, -0.9)

    resetRig()
    rig.current = 'crack'
    rig.crackFrom = { position: from.clone().sub(start), target: new Vector3(), fov: 0 }

    s.position = 0
    syncRig()
    expect(rig.camera.position.distanceTo(from)).toBeCloseTo(0)

    s.position = 1.5
    syncRig()
    expect(
      rig.camera.position.distanceTo(new Vector3().copy(crack.camera.value.position as Vector3)),
    ).toBeCloseTo(0)
  })

  it('keeps the crucible stand out of the line of sight to the mould', async () => {
    await project.ready
    // Front upright of the crucible stand, padded by a few centimetres.
    const post = {
      x: CRUCIBLE.x,
      z: CRUCIBLE.z + 0.52,
      halfX: 0.09,
      halfZ: 0.08,
      top: CRUCIBLE.axleY,
    }
    const rim = 0.16
    const piece = [
      [0, 0],
      [rim, 0],
      [-rim, 0],
      [0, rim],
      [0, -rim],
    ].map(([dx, dz]) => new Vector3(SLOT.x + dx!, SLOT.y, SLOT.z + dz!))
    const length = val(crackSheet.sequence.pointer.length)
    for (let t = 0; t <= length; t += 0.25) {
      crackSheet.sequence.position = t
      const eye = new Vector3().copy(crack.camera.value.position as Vector3)
      for (const point of piece) {
        for (let u = 0; u <= 1; u += 0.02) {
          const p = eye.clone().lerp(point, u)
          const blocked =
            Math.abs(p.x - post.x) < post.halfX &&
            Math.abs(p.z - post.z) < post.halfZ &&
            p.y < post.top
          expect(blocked, `blocked at t=${t}`).toBe(false)
        }
      }
    }
  })
})
