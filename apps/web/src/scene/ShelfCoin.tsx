import type { MouldId } from '@foundry/chain'
import { useEffect, useMemo } from 'react'
import { type BufferGeometry, type Material, MeshStandardMaterial } from 'three'
import type { ShelfCast } from '@/shelf/store'
import { createPieceGeometry, THICKNESS } from './pieces'
import { createCastMetal } from './shaders/castMetal'
import { createStampTexture } from './stampTexture'

const STAMP_SIZE = 128

export interface PieceKit {
  geometry: (mould: MouldId) => { body: BufferGeometry; face: BufferGeometry }
  metal: Material
}

/** Cold metal shared by every piece on the shelf, and one set of geometry per mould. */
export function usePieceKit(): PieceKit {
  const { kit, dispose } = useMemo(() => {
    const metal = createCastMetal()
    metal.userData.uniforms.uHeat.value = 0
    const cache = new Map<MouldId, { body: BufferGeometry; face: BufferGeometry }>()
    const geometry = (mould: MouldId) => {
      let entry = cache.get(mould)
      if (!entry) {
        entry = createPieceGeometry(mould)
        cache.set(mould, entry)
      }
      return entry
    }
    const dispose = () => {
      for (const { body, face } of cache.values()) {
        body.dispose()
        face.dispose()
      }
      metal.dispose()
    }
    return { kit: { geometry, metal }, dispose }
  }, [])
  useEffect(() => dispose, [dispose])
  return kit
}

/** One cold piece with its stamp, in piece space: stamped face up, centred on the origin. */
export function PieceBody({ cast, kit }: { cast: ShelfCast; kit: PieceKit }) {
  const mould = cast.mould as MouldId
  const { body, face } = kit.geometry(mould)
  const ink = useMemo(() => {
    const alphaMap = createStampTexture(cast.tokenId, cast.caster, mould, STAMP_SIZE)
    return new MeshStandardMaterial({
      name: 'M_Stamp_Ink',
      color: '#3b2413',
      roughness: 0.85,
      metalness: 0.3,
      transparent: true,
      alphaMap,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  }, [cast.tokenId, cast.caster, mould])

  useEffect(
    () => () => {
      ink.alphaMap?.dispose()
      ink.dispose()
    },
    [ink],
  )

  return (
    <>
      <mesh geometry={body} material={kit.metal} castShadow />
      <mesh geometry={face} material={ink} position-y={THICKNESS / 2 + 0.0005} />
    </>
  )
}
