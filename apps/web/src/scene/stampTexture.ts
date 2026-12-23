import { ADVANCE, glyphPath, shortAddress, stampText, textWidth } from '@foundry/chain'
import { CanvasTexture } from 'three'
import type { Address } from 'viem'

const SIZE = 512
// The coin in the on-chain SVG is a 200 radius circle centred on (300, 290); the texture covers it.
const COIN = { x: 300, y: 290, r: 200 }
const LINES = [
  { scale: 6, y: 200 },
  { scale: 2, y: 300 },
]

/**
 * Same strokes as CastArt.sol draws for a coin, in white so the texture can serve as an alpha map
 * for the stamped ink.
 */
export function createStampTexture(tokenId: bigint, caster: Address, size = SIZE): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const k = size / (COIN.r * 2)

  ctx.strokeStyle = '#fff'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 1.2

  const texts = [stampText(tokenId), shortAddress(caster)]
  texts.forEach((text, i) => {
    const { scale, y } = LINES[i]!
    const x = COIN.x - (textWidth(text.length) * scale) / 2
    for (let c = 0; c < text.length; c++) {
      ctx.setTransform(k, 0, 0, k, -(COIN.x - COIN.r) * k, -(COIN.y - COIN.r) * k)
      ctx.translate(x, y)
      ctx.scale(scale, scale)
      ctx.translate(c * ADVANCE, 0)
      ctx.stroke(new Path2D(glyphPath(text[c]!)))
    }
  })

  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}
