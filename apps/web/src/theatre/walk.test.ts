import { val } from '@theatre/core'
import { describe, expect, it } from 'vitest'
import { project } from './project'
import { walkCamera, walkFog, walkFurnace, walkSheet } from './walk'

describe('walk sheet', () => {
  it('loads the exported state', async () => {
    await project.ready
    expect(val(walkSheet.sequence.pointer.length)).toBe(10)
  })

  it('starts wide on the floor and ends facing the shelf', async () => {
    await project.ready
    walkSheet.sequence.position = 0
    expect(walkCamera.value.position).toEqual({ x: 2.4, y: 2.3, z: 4.2 })

    walkSheet.sequence.position = 10
    expect(walkCamera.value.position).toEqual({ x: 0.6, y: 2.05, z: -1.6 })
    expect(walkCamera.value.target).toEqual({ x: -1.95, y: 1.8, z: -7.1 })
  })

  it('eases between shots instead of jumping', async () => {
    await project.ready
    walkSheet.sequence.position = 1.25
    const { x } = walkCamera.value.position
    expect(x).toBeLessThan(2.4)
    expect(x).toBeGreaterThan(-2.7)
    expect(walkFurnace.value.intensity).toBeLessThan(24)
    expect(walkFurnace.value.intensity).toBeGreaterThan(16)
    expect(walkFog.value.density).toBeLessThan(0.07)
  })
})
