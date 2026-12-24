import { type MouldId, mouldById, moulds } from '@foundry/chain'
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
            <Cavity mould={mould.id} m={m} />
          </group>
        </group>
      ))}
    </group>
  )
}

function Cavity({ mould, m }: { mould: MouldId; m: FoundryMaterials }) {
  if (mouldById(mould).key === 'coin') {
    return (
      <mesh material={m.soot}>
        <cylinderGeometry args={[0.16, 0.16, 0.004, 40]} />
      </mesh>
    )
  }
  return <PieceCavity mould={mould} m={m} />
}

/** The same outline the piece is cast in, pressed into the sand. */
function PieceCavity({ mould, m }: { mould: MouldId; m: FoundryMaterials }) {
  const face = useMemo(() => {
    const { body, face } = createPieceGeometry(mould)
    body.dispose()
    return face
  }, [mould])
  useEffect(() => () => face.dispose(), [face])
  return <mesh geometry={face} material={m.soot} />
}
