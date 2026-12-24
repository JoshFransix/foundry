import { CuboidCollider, CylinderCollider, Physics, RigidBody } from '@react-three/rapier'
import { type MouldId, mouldById } from '@foundry/chain'
import { useCallback, useEffect } from 'react'
import { BOARD, COIN, DEPTH, LIP, RAIL, shelves } from '@/shelf/slots'
import { type Motion, type ShelfCast, useShelf } from '@/shelf/store'
import { SHELF } from './layout'
import { pieceSpec, shelfPose } from './pieces'
import { type PieceKit, PieceBody } from './ShelfCoin'

const DROP_HEIGHT = 0.45
const DROP_TIMEOUT = 4000
const EVICT_TIMEOUT = 3500

interface ShelfMotionProps {
  motions: Motion[]
  kit: PieceKit
}

export default function ShelfMotion({ motions, kit }: ShelfMotionProps) {
  return (
    <Physics gravity={[0, -9.81, 0]}>
      <Rack />
      {motions.map((motion) =>
        motion.kind === 'drop' ? (
          <Drop key={`d${motion.cast.tokenId}`} motion={motion} kit={kit} />
        ) : (
          <Evict key={`e${motion.cast.tokenId}`} motion={motion} kit={kit} />
        ),
      )}
    </Physics>
  )
}

function Rack() {
  const length = SHELF.to - SHELF.from
  const centre = (SHELF.from + SHELF.to) / 2
  return (
    <RigidBody type="fixed" colliders={false}>
      {shelves.map(({ top, rail, lip }) => (
        <group key={top}>
          <CuboidCollider
            args={[length / 2, BOARD / 2, DEPTH / 2]}
            position={[centre, top - BOARD / 2, SHELF.z]}
          />
          <CuboidCollider
            args={[length / 2, RAIL.size / 2, RAIL.size / 2]}
            position={[centre, rail.y, rail.z]}
          />
          <CuboidCollider
            args={[length / 2, LIP.height / 2, LIP.size / 2]}
            position={[centre, lip.y, lip.z]}
          />
        </group>
      ))}
      <CuboidCollider args={[20, 0.1, 20]} position={[0, -0.1, 0]} />
    </RigidBody>
  )
}

function useSettle(motion: Motion, ms: number) {
  const settle = useCallback(() => useShelf.getState().settle(motion), [motion])
  useEffect(() => {
    const timer = setTimeout(settle, ms)
    return () => clearTimeout(timer)
  }, [settle, ms])
  return settle
}

function Collider({ cast }: { cast: ShelfCast }) {
  const mould = cast.mould as MouldId
  if (mouldById(mould).key === 'coin') {
    return <CylinderCollider args={[COIN.thickness / 2, COIN.radius]} />
  }
  return <CuboidCollider args={pieceSpec(mould).collider} />
}

function Drop({ motion, kit }: { motion: Motion; kit: PieceKit }) {
  const pose = shelfPose(motion.cast.tokenId, motion.cast.mould as MouldId)
  const settle = useSettle(motion, DROP_TIMEOUT)
  return (
    <RigidBody
      colliders={false}
      position={[pose.x, pose.y + DROP_HEIGHT, pose.z]}
      // Slightly more upright than at rest, so it rocks back onto the rail as it lands.
      rotation={[pose.tilt + 0.07, 0, 0.04]}
      restitution={0.2}
      friction={0.9}
      onSleep={settle}
    >
      <Collider cast={motion.cast} />
      <PieceBody cast={motion.cast} kit={kit} />
    </RigidBody>
  )
}

function Evict({ motion, kit }: { motion: Motion; kit: PieceKit }) {
  const pose = shelfPose(motion.cast.tokenId, motion.cast.mould as MouldId)
  useSettle(motion, EVICT_TIMEOUT)
  return (
    <RigidBody
      colliders={false}
      position={[pose.x, pose.y, pose.z]}
      rotation={[pose.tilt, 0, 0]}
      linearVelocity={[0, 0.5, 1.3]}
      angularVelocity={[2.5, 0, 1]}
      restitution={0.3}
      friction={0.6}
    >
      <Collider cast={motion.cast} />
      <PieceBody cast={motion.cast} kit={kit} />
    </RigidBody>
  )
}
