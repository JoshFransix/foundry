import { types } from '@theatre/core'

export const point = (x: number, y: number, z: number) =>
  types.compound({
    x: types.number(x, { nudgeMultiplier: 0.01 }),
    y: types.number(y, { nudgeMultiplier: 0.01 }),
    z: types.number(z, { nudgeMultiplier: 0.01 }),
  })

export const unit = (value: number) => types.number(value, { range: [0, 1], nudgeMultiplier: 0.01 })

export const cameraProps = (
  position: [number, number, number],
  target: [number, number, number],
) => ({
  position: point(...position),
  target: point(...target),
  fov: types.number(36, { range: [20, 70] }),
})
