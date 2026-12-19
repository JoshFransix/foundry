import { types } from '@theatre/core'
import { project } from './project'

export const walkSheet = project.sheet('Walk')

const point = (x: number, y: number, z: number) =>
  types.compound({
    x: types.number(x, { nudgeMultiplier: 0.01 }),
    y: types.number(y, { nudgeMultiplier: 0.01 }),
    z: types.number(z, { nudgeMultiplier: 0.01 }),
  })

export const walkCamera = walkSheet.object('Camera', {
  position: point(2, 1.7, 9),
  target: point(-4, 1.2, -4),
  fov: types.number(40, { range: [20, 70] }),
})

export const walkFurnace = walkSheet.object('Furnace', {
  intensity: types.number(60, { range: [0, 300] }),
  flicker: types.number(0.2, { range: [0, 1] }),
})

export const walkFog = walkSheet.object('Fog', {
  density: types.number(0.05, { range: [0, 0.2], nudgeMultiplier: 0.001 }),
})
