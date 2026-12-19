import { SHELF } from './layout'
import { useMaterials } from './materials'

export function Shelf() {
  const m = useMaterials()
  const length = SHELF.to - SHELF.from
  const centre = (SHELF.from + SHELF.to) / 2
  return (
    <group name="Shelf" position={[centre, 0, SHELF.z]}>
      {SHELF.heights.map((y) => (
        <mesh key={y} name="Shelf_Rail" position-y={y} castShadow receiveShadow material={m.iron}>
          <boxGeometry args={[length, 0.05, 0.4]} />
        </mesh>
      ))}
    </group>
  )
}
