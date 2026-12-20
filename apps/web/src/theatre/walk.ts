import { types } from '@theatre/core'
import { project } from './project'
import { point } from './props'

export const walkSheet = project.sheet('Walk')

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
