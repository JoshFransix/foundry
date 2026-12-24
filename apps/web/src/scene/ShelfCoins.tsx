import { type MouldId, shortAddress } from '@foundry/chain'
import { Html } from '@react-three/drei'
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { lazy, Suspense, useEffect, useState } from 'react'
import { COIN } from '@/shelf/slots'
import { type ShelfCast, useShelf } from '@/shelf/store'
import styles from './scene.module.css'
import { shelfPose } from './pieces'
import { PieceBody, type PieceKit, usePieceKit } from './ShelfCoin'

// Rapier is a large download, so it is only fetched once a coin actually has to move.
const ShelfMotion = lazy(() => import('./ShelfMotion'))

interface ShelfCoinsProps {
  onOpen?: (tokenId: bigint) => void
}

export function ShelfCoins({ onOpen }: ShelfCoinsProps) {
  const casts = useShelf((s) => s.casts)
  const motions = useShelf((s) => s.motions)
  const kit = usePieceKit()
  const [hovered, setHovered] = useState<bigint | null>(null)
  const gl = useThree((s) => s.gl)

  useEffect(() => {
    gl.shadowMap.needsUpdate = true
  }, [gl, casts])

  useFrame(() => {
    if (motions.length > 0) gl.shadowMap.needsUpdate = true
  })

  useEffect(() => {
    document.body.style.cursor = hovered === null ? '' : 'pointer'
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  const dropping = new Set(motions.filter((m) => m.kind === 'drop').map((m) => m.cast.tokenId))

  return (
    <group name="Shelf_Coins">
      {casts
        .filter((cast) => !dropping.has(cast.tokenId))
        .map((cast) => (
          <ShelvedCoin
            key={cast.tokenId.toString()}
            cast={cast}
            kit={kit}
            hovered={hovered === cast.tokenId}
            onHover={setHovered}
            onOpen={onOpen}
          />
        ))}
      {motions.length > 0 && (
        <Suspense fallback={null}>
          <ShelfMotion motions={motions} kit={kit} />
        </Suspense>
      )}
    </group>
  )
}

interface ShelvedCoinProps {
  cast: ShelfCast
  kit: PieceKit
  hovered: boolean
  onHover: (tokenId: bigint | null) => void
  onOpen?: (tokenId: bigint) => void
}

function ShelvedCoin({ cast, kit, hovered, onHover, onOpen }: ShelvedCoinProps) {
  const pose = shelfPose(cast.tokenId, cast.mould as MouldId)
  const stop = (event: ThreeEvent<PointerEvent | MouseEvent>) => event.stopPropagation()

  return (
    <group position={[pose.x, pose.y, pose.z]}>
      <group
        rotation-x={pose.tilt}
        scale={hovered ? 1.06 : 1}
        onPointerOver={(e) => {
          stop(e)
          onHover(cast.tokenId)
        }}
        onPointerOut={(e) => {
          stop(e)
          onHover(null)
        }}
        onClick={(e) => {
          stop(e)
          onOpen?.(cast.tokenId)
        }}
      >
        <PieceBody cast={cast} kit={kit} />
      </group>
      {hovered && (
        <Html center position-y={COIN.radius + 0.1} className={styles.tag} zIndexRange={[5, 0]}>
          <strong>#{cast.tokenId.toString()}</strong>
          <span>{shortAddress(cast.caster)}</span>
        </Html>
      )}
    </group>
  )
}
