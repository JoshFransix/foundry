import { useEffect, useMemo } from 'react'
import {
  type BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  type Material,
  MeshStandardMaterial,
} from 'three'
import { COIN } from '@/shelf/slots'
import type { ShelfCast } from '@/shelf/store'
import { createCastMetal } from './shaders/castMetal'
import { createStampTexture } from './stampTexture'

const STAMP_SIZE = 128

export interface CoinKit {
  body: BufferGeometry
  face: BufferGeometry
  metal: Material
}

/** Geometry and cold metal shared by every coin on the shelf. */
export function useCoinKit(): CoinKit {
  const kit = useMemo(() => {
    const metal = createCastMetal()
    metal.userData.uniforms.uHeat.value = 0
    return {
      body: new CylinderGeometry(COIN.radius, COIN.radius, COIN.thickness, 40),
      face: new CircleGeometry(COIN.radius, 40),
      metal,
    }
  }, [])
  useEffect(
    () => () => {
      kit.body.dispose()
      kit.face.dispose()
      kit.metal.dispose()
    },
    [kit],
  )
  return kit
}

/** One cold coin with its stamp, in coin space: stamped face up, centred on the origin. */
export function CoinBody({ cast, kit }: { cast: ShelfCast; kit: CoinKit }) {
  const ink = useMemo(() => {
    const alphaMap = createStampTexture(cast.tokenId, cast.caster, STAMP_SIZE)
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
  }, [cast.tokenId, cast.caster])

  useEffect(
    () => () => {
      ink.alphaMap?.dispose()
      ink.dispose()
    },
    [ink],
  )

  return (
    <>
      <mesh geometry={kit.body} material={kit.metal} castShadow />
      <mesh
        geometry={kit.face}
        material={ink}
        position-y={COIN.thickness / 2 + 0.0005}
        rotation-x={-Math.PI / 2}
      />
    </>
  )
}
