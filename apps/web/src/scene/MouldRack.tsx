import { type MouldKey, moulds } from '@foundry/chain'
import { RACK } from './layout'
import { type FoundryMaterials, useMaterials } from './materials'

const BOARDS = [0.6, RACK.shelfY, 1.7]
const BLOCK = { w: 0.5, h: 0.16 }

export function MouldRack() {
  const m = useMaterials()
  return (
    <group name="Mould_Rack" position={[RACK.x, 0, 0]}>
      {BOARDS.map((y) => (
        <mesh
          key={y}
          name="Mould_Rack_Board"
          position={[0, y - 0.03, -2.25]}
          castShadow
          receiveShadow
          material={m.iron}
        >
          <boxGeometry args={[0.7, 0.05, 6]} />
        </mesh>
      ))}
      {[-5.2, 0.7].map((z) => (
        <mesh key={z} name="Mould_Rack_Upright" position={[0, 1, z]} castShadow material={m.iron}>
          <boxGeometry args={[0.7, 2, 0.06]} />
        </mesh>
      ))}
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
        <mesh rotation-x={Math.PI / 2} material={m.soot}>
          <ringGeometry args={[0.08, 0.14, 40]} />
        </mesh>
      )
    case 'key':
      return (
        <group rotation-x={-Math.PI / 2}>
          <mesh position-y={0.1} material={m.soot}>
            <ringGeometry args={[0.025, 0.06, 28]} />
          </mesh>
          <mesh position-y={-0.04} material={m.soot}>
            <planeGeometry args={[0.035, 0.22]} />
          </mesh>
        </group>
      )
    case 'bust':
      return (
        <mesh scale={[1, 0.08, 1.25]} material={m.soot}>
          <sphereGeometry args={[0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      )
  }
}
