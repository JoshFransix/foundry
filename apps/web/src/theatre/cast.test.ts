import { val } from '@theatre/core'
import { describe, expect, it } from 'vitest'
import {
  cool,
  crack,
  pour,
  POUR_RAISED,
  pourSheet,
  shelve,
  stamp,
  stampSheet,
  STAMP_HIT,
} from './cast'
import { project } from './project'

function end(sheet: typeof pourSheet) {
  sheet.sequence.position = val(sheet.sequence.pointer.length)
}

describe('cast sheets', () => {
  it('holds the crucible lifted but dry while the wallet signs', async () => {
    await project.ready
    pourSheet.sequence.position = POUR_RAISED
    expect(pour.crucible.value.tilt).toBeGreaterThan(0)
    expect(pour.stream.value.flow).toBe(0)
  })

  it('ends the pour upright, drained and full', async () => {
    await project.ready
    end(pourSheet)
    expect(pour.crucible.value.tilt).toBe(0)
    expect(pour.stream.value.flow).toBe(2)
    expect(pour.metal.value.fill).toBe(1)
  })

  it('cools to a dull glow and stamps on the hit', async () => {
    await project.ready
    end(cool.camera.sheet)
    expect(cool.metal.value.heat).toBeCloseTo(0.45)
    expect(stamp.metal.value.heat).toBeCloseTo(0.45)

    stampSheet.sequence.position = STAMP_HIT - 0.2
    expect(stamp.stamp.value.reveal).toBe(0)
    end(stampSheet)
    expect(stamp.stamp.value.reveal).toBe(1)
    expect(stamp.press.value.ram).toBe(0)
  })

  it('hands the piece from the die to the shelf', async () => {
    await project.ready
    end(stampSheet)
    shelve.piece.sheet.sequence.position = 0
    expect(shelve.piece.value.position).toEqual(stamp.piece.value.position)
    end(shelve.piece.sheet)
    expect(shelve.piece.value.turn).toBe(1)
  })

  it('cracks all the way through', async () => {
    await project.ready
    end(crack.camera.sheet)
    expect(crack.metal.value.crack).toBe(1)
  })
})
