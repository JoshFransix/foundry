import { type MouldId, type MouldKey, moulds } from '@foundry/chain'
import { useEffect, useMemo } from 'react'
import { RACK } from './layout'
import { type FoundryMaterials, useMaterials } from './materials'
import { createPieceGeometry } from './pieces'

const BOARDS = [0.45, RACK.shelfY, 1.85]
const DEPTH = 0.75
const BLOCK = { w: 0.5, h: 0.18 }

export function MouldRack() {
  const m = useMaterials()
  const length = RACK.to - RACK.from
  const centre = (RACK.from + RACK.to) / 2
  const top = BOARDS[BOARDS.length - 1]! + 0.15
  return (
    <group name="Mould_Rack" position={[RACK.x, 0, 0]}>
      {BOARDS.map((y) => (
        <mesh
          key={y}
          name="Mould_Rack_Board"
          position={[0, y - 0.025, centre]}
          castShadow
          receiveShadow
          material={m.iron}
        >
          <boxGeometry args={[DEPTH, 0.05, length]} />
        </mesh>
      ))}
      {[RACK.from, centre, RACK.to].map((z) =>
        [-1, 1].map((s) => (
          <mesh
            key={`${z}${s}`}
            name="Mould_Rack_Post"
            position={[(s * (DEPTH - 0.05)) / 2, top / 2, z]}
            castShadow
            material={m.iron}
          >
            <boxGeometry args={[0.05, top, 0.05]} />
          </mesh>
        )),
      )}
      {moulds.map((mould, i) => (
        <group
          key={mould.key}
          name={`Mould_${mould.label}`}
          position={[0, RACK.shelfY + BLOCK.h / 2, RACK.slots[i]]}
        >
          <mesh castShadow receiveShadow material={m.sand}>
            <boxGeometry args={[BLOCK.w, BLOCK.h, BLOCK.w]} />
          </mesh>
          <group name={`Mould_${mould.label}_Cavity`} position-y={BLOCK.h / 2 + 0.002}>
            <Cavity shape={mould.key} m={m} />
          </group>
        </group>
      ))}
    </group>
  )
}

function Cavity({ shape, m }: { shape: MouldKey; m: FoundryMaterials }) {
  switch (shape) {
    case 'coin':
      return (
        <mesh material={m.soot}>
          <cylinderGeometry args={[0.16, 0.16, 0.004, 40]} />
        </mesh>
      )
    case 'ring':
      return (
        <mesh rotation-x={-Math.PI / 2} material={m.soot}>
          <ringGeometry args={[0.08, 0.14, 40]} />
        </mesh>
      )
    case 'key':
      return <KeyCavity m={m} />
    case 'bust':
      return (
        <mesh scale={[1, 0.08, 1.25]} material={m.soot}>
          <sphereGeometry args={[0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      )
  }
}

const KEY: MouldId = 2

/** The same outline the key is cast in, pressed into the sand. */
function KeyCavity({ m }: { m: FoundryMaterials }) {
  const face = useMemo(() => createPieceGeometry(KEY).face, [])
  useEffect(() => () => face.dispose(), [face])
  return <mesh geometry={face} material={m.soot} />
}
