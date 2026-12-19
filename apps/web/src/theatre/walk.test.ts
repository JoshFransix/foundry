import { val } from '@theatre/core'
import { describe, expect, it } from 'vitest'
import { project } from './project'
import { walkCamera, walkFog, walkFurnace, walkSheet } from './walk'

describe('walk sheet', () => {
  it('loads the exported state', async () => {
    await project.ready
    expect(val(walkSheet.sequence.pointer.length)).toBe(10)
  })

  it('starts at the door and ends over the casting bench', async () => {
    await project.ready
    walkSheet.sequence.position = 0
    expect(walkCamera.value.position).toEqual({ x: 2, y: 1.7, z: 9 })

    walkSheet.sequence.position = 10
    expect(walkCamera.value.position).toEqual({ x: 0.6, y: 2.2, z: 1.6 })
    expect(walkCamera.value.target).toEqual({ x: -1.5, y: 0.9, z: -2.5 })
  })

  it('eases between shots instead of jumping', async () => {
    await project.ready
    walkSheet.sequence.position = 1.25
    const { x } = walkCamera.value.position
    expect(x).toBeLessThan(2)
    expect(x).toBeGreaterThan(-1)
    expect(walkFurnace.value.intensity).toBeGreaterThan(40)
    expect(walkFog.value.density).toBeLessThan(0.07)
  })
})
