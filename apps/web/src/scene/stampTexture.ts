import {
  ADVANCE,
  CELL_HEIGHT,
  glyphPath,
  type MouldId,
  mouldById,
  shortAddress,
  stampText,
  textWidth,
} from '@foundry/chain'
import { CanvasTexture } from 'three'
import type { Address } from 'viem'
import { pieceSpec } from './pieces'

const SIZE = 512

interface Line {
  text: string
  /** Centre of the line in SVG units. */
  x: number
  y: number
  scale: number
  /** Quarter turns clockwise; 1 runs the line down the piece. */
  turn?: number
}

function linesFor(mould: MouldId, tokenId: bigint, caster: Address): Line[] {
  const id = stampText(tokenId)
  const address = shortAddress(caster)
  if (mouldById(mould).key === 'key') {
    // The number sits on the bow above the hole, the address runs down the shaft.
    return [
      { text: id, x: 300, y: 100, scale: Math.min(2, 76 / textWidth(id.length)) },
      { text: address, x: 300, y: 295, scale: 1.5, turn: 1 },
    ]
  }
  // Same layout as CastArt.sol draws on the coin.
  return [
    { text: id, x: 300, y: 200 + (CELL_HEIGHT * 6) / 2, scale: 6 },
    { text: address, x: 300, y: 300 + CELL_HEIGHT, scale: 2 },
  ]
}

/**
 * The stamp strokes in white over the piece's art box, so the texture can serve as an alpha map for
 * the stamped ink.
 */
export function createStampTexture(
  tokenId: bigint,
  caster: Address,
  mould: MouldId,
  size = SIZE,
): CanvasTexture {
  const { art } = pieceSpec(mould)
  const k = size / Math.max(art.width, art.height)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(art.width * k)
  canvas.height = Math.round(art.height * k)
  const ctx = canvas.getContext('2d')!

  ctx.strokeStyle = '#fff'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.2

  for (const { text, x, y, scale, turn = 0 } of linesFor(mould, tokenId, caster)) {
    for (let c = 0; c < text.length; c++) {
      ctx.setTransform(k, 0, 0, k, -art.x * k, -art.y * k)
      ctx.translate(x, y)
      ctx.rotate((turn * Math.PI) / 2)
      ctx.scale(scale, scale)
      ctx.translate(-textWidth(text.length) / 2 + c * ADVANCE, -CELL_HEIGHT / 2)
      ctx.stroke(new Path2D(glyphPath(text[c]!)))
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}
