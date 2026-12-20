import type { Material } from 'three'
import { ROOM } from './layout'
import { useMaterials } from './materials'

const COLUMNS = [-2, 3, 8]
const WINDOWS = [-4.6, 0.5, 5.5]
const TRUSSES = [-6, -1, 4, 9]
const PANES = { width: 2.6, height: 2.4, bottom: 3.6, cols: 4, rows: 3 }

function IBeam({ length, material }: { length: number; material: Material }) {
  return (
    <group>
      <mesh castShadow receiveShadow material={material}>
        <boxGeometry args={[0.06, length, 0.32]} />
      </mesh>
      {[-0.15, 0.15].map((z) => (
        <mesh key={z} position-z={z} castShadow receiveShadow material={material}>
          <boxGeometry args={[0.3, length, 0.03]} />
        </mesh>
      ))}
    </group>
  )
}

function Window({ x }: { x: number }) {
  const m = useMaterials()
  const { width, height, bottom, cols, rows } = PANES
  const y = bottom + height / 2
  return (
    <group name="Window" position={[x, y, ROOM.back + 0.21]}>
      <mesh material={m.window}>
        <planeGeometry args={[width, height]} />
      </mesh>
      {Array.from({ length: cols + 1 }, (_, i) => (
        <mesh key={`c${i}`} position-x={-width / 2 + (i * width) / cols} material={m.iron}>
          <boxGeometry args={[0.05, height, 0.05]} />
        </mesh>
      ))}
      {Array.from({ length: rows + 1 }, (_, i) => (
        <mesh key={`r${i}`} position-y={-height / 2 + (i * height) / rows} material={m.iron}>
          <boxGeometry args={[width, 0.05, 0.05]} />
        </mesh>
      ))}
    </group>
  )
}

export function Room() {
  const m = useMaterials()
  return (
    <group name="Foundry_Room">
      <mesh name="Floor" rotation-x={-Math.PI / 2} receiveShadow material={m.soot}>
        <planeGeometry args={[26, 22]} />
      </mesh>
      <mesh
        name="Wall_Back"
        position={[1, ROOM.roof / 2, ROOM.back]}
        receiveShadow
        material={m.brick}
      >
        <boxGeometry args={[24, ROOM.roof, 0.4]} />
      </mesh>
      <mesh
        name="Wall_Left"
        position={[ROOM.left, ROOM.roof / 2, 1]}
        receiveShadow
        material={m.brick}
      >
        <boxGeometry args={[0.4, ROOM.roof, 18]} />
      </mesh>
      {WINDOWS.map((x) => (
        <Window key={x} x={x} />
      ))}
      {COLUMNS.map((x) => (
        <group key={x} name="Column" position={[x, ROOM.roof / 2, ROOM.back + 0.4]}>
          <IBeam length={ROOM.roof} material={m.iron} />
        </group>
      ))}
      {TRUSSES.map((z) => (
        <group
          key={z}
          name="Truss"
          position={[1, ROOM.roof - 0.4, z]}
          rotation={[Math.PI / 2, 0, Math.PI / 2]}
        >
          <IBeam length={22} material={m.iron} />
        </group>
      ))}
    </group>
  )
}
