import { val } from '@theatre/core'
import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { LEAN, slots } from '@/shelf/slots'
import { shelve, shelveSheet } from '@/theatre/cast'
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
