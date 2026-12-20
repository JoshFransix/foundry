import { type ISheet, types } from '@theatre/core'
import { project } from './project'
import { cameraProps, point, unit } from './props'

const camera = cameraProps([-3.6, 1.9, -0.6], [-1.7, 1, -2.6])

export const pourSheet = project.sheet('Pour')
export const pour = {
  camera: pourSheet.object('Camera', camera),
  crucible: pourSheet.object('Crucible', { tilt: unit(0) }),
  /** 0 to 1 the head of the stream travels down, 1 to 2 the tail follows it. */
  stream: pourSheet.object('Stream', {
    flow: types.number(0, { range: [0, 2], nudgeMultiplier: 0.01 }),
  }),
  metal: pourSheet.object('Metal', { fill: unit(0), heat: unit(1) }),
}
/** Where the crucible holds, lifted and ready, while the wallet asks for a signature. */
export const POUR_RAISED = 0.8

export const coolSheet = project.sheet('Cool')
export const cool = {
  camera: coolSheet.object('Camera', camera),
  metal: coolSheet.object('Metal', { heat: unit(1) }),
}

export const stampSheet = project.sheet('Stamp')
export const stamp = {
  camera: stampSheet.object('Camera', camera),
  piece: stampSheet.object('Piece', { position: point(-1.65, 1.025, -2.6), turn: unit(0) }),
  press: stampSheet.object('Press', { ram: unit(0) }),
  stamp: stampSheet.object('Stamp', { reveal: unit(0) }),
  metal: stampSheet.object('Metal', { heat: unit(0.45) }),
}
/** Seconds into the Stamp sheet when the ram meets the piece. */
export const STAMP_HIT = 3.1

export const shelveSheet = project.sheet('Shelve')
export const shelve = {
  camera: shelveSheet.object('Camera', camera),
  piece: shelveSheet.object('Piece', { position: point(1.1, 0.845, -5.8), turn: unit(0) }),
}

export const crackSheet = project.sheet('Crack')
export const crack = {
  camera: crackSheet.object('Camera', camera),
  metal: crackSheet.object('Metal', { heat: unit(1), crack: unit(0) }),
}

export type CastSheetKey = 'pour' | 'cool' | 'stamp' | 'shelve' | 'crack'

type Objects = Record<string, { readonly value: unknown }>

export const castSheets: Record<CastSheetKey, { sheet: ISheet; objects: Objects }> = {
  pour: { sheet: pourSheet, objects: pour },
  cool: { sheet: coolSheet, objects: cool },
  stamp: { sheet: stampSheet, objects: stamp },
  shelve: { sheet: shelveSheet, objects: shelve },
  crack: { sheet: crackSheet, objects: crack },
}
