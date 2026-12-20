import { SHELF } from './layout'
import { useMaterials } from './materials'

const DEPTH = 0.42
const HEIGHT = 2.5

export function Shelf() {
  const m = useMaterials()
  const length = SHELF.to - SHELF.from
  const centre = (SHELF.from + SHELF.to) / 2
  const uprights = [-length / 2, -length / 6, length / 6, length / 2]
  return (
    <group name="Shelf" position={[centre, 0, SHELF.z]}>
      {SHELF.heights.map((y) => (
        <mesh key={y} name="Shelf_Rail" position-y={y} castShadow receiveShadow material={m.iron}>
          <boxGeometry args={[length, 0.04, DEPTH]} />
        </mesh>
      ))}
      {uprights.map((x) => (
        <group key={x} position-x={x}>
          {[-1, 1].map((s) => (
            <mesh
              key={s}
              position={[0, HEIGHT / 2, (s * (DEPTH - 0.04)) / 2]}
              castShadow
              material={m.iron}
            >
              <boxGeometry args={[0.05, HEIGHT, 0.04]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
