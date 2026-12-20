// World positions in metres, matching the Blender scene (Y up, 1 unit = 1 m).
export const FURNACE = { x: -6, z: -5.2, radius: 1.25, mouthY: 1.3 } as const
export const CRUCIBLE = { x: -2.75, z: -2.6, axleY: 1.15 } as const
export const BENCH = { x: -1.15, z: -2.6, top: 0.86, slotX: -0.5 } as const
export const RACK = {
  x: -8.9,
  shelfY: 1.15,
  from: -2.7,
  to: 2.7,
  slots: [-1.8, -0.6, 0.6, 1.8],
} as const
export const PRESS = [1.1, 0, -5.8] as const
export const SHELF = { z: -7.1, from: -3.8, to: 0.2, heights: [0.9, 1.5, 2.1] } as const
export const ROOM = { back: -8, left: -10, roof: 7 } as const
