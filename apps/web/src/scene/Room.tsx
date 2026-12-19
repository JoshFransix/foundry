import { useMaterials } from './materials'

const COLUMNS = [-2, 3, 8]

export function Room() {
  const m = useMaterials()
  return (
    <group name="Foundry_Room">
      <mesh name="Floor" rotation-x={-Math.PI / 2} receiveShadow material={m.soot}>
        <planeGeometry args={[26, 18]} />
      </mesh>
      <mesh name="Wall_Back" position={[0, 3.5, -8]} receiveShadow material={m.brick}>
        <boxGeometry args={[26, 7, 0.4]} />
      </mesh>
      <mesh name="Wall_Left" position={[-10, 3.5, 0]} receiveShadow material={m.brick}>
        <boxGeometry args={[0.4, 7, 18]} />
      </mesh>
      {COLUMNS.map((x) => (
        <mesh
          key={x}
          name={`Column_${x}`}
          position={[x, 3.5, -7.5]}
          castShadow
          receiveShadow
          material={m.iron}
        >
          <boxGeometry args={[0.45, 7, 0.45]} />
        </mesh>
      ))}
    </group>
  )
}
