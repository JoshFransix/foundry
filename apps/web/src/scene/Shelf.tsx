import { BOARD, LIP, RAIL, shelves } from '@/shelf/slots'
import { SHELF } from './layout'
import { useMaterials } from './materials'

const DEPTH = 0.42
const HEIGHT = 3.05
const POST = 0.05

export function Shelf() {
  const m = useMaterials()
  const length = SHELF.to - SHELF.from
  const centre = (SHELF.from + SHELF.to) / 2
  const back = -(DEPTH - POST) / 2
  const front = (DEPTH - POST) / 2
  // Front posts only at the ends, so none of them stands in front of a coin.
  const posts: [number, number][] = [
    [-length / 2, back],
    [-length / 2, front],
    [-length / 6, back],
    [length / 6, back],
    [length / 2, back],
    [length / 2, front],
  ]

  return (
    <group name="Shelf" position={[centre, 0, SHELF.z]}>
      {shelves.map(({ top, rail, lip }) => (
        <group key={top}>
          <mesh
            name="Shelf_Board"
            position-y={top - BOARD / 2}
            castShadow
            receiveShadow
            material={m.iron}
          >
            <boxGeometry args={[length, BOARD, DEPTH]} />
          </mesh>
          <mesh name="Shelf_Rail" position={[0, rail.y, rail.z - SHELF.z]} material={m.iron}>
            <boxGeometry args={[length, RAIL.size, RAIL.size]} />
          </mesh>
          <mesh name="Shelf_Lip" position={[0, lip.y, lip.z - SHELF.z]} material={m.iron}>
            <boxGeometry args={[length, LIP.height, LIP.size]} />
          </mesh>
        </group>
      ))}
      {posts.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, HEIGHT / 2, z]} castShadow material={m.iron}>
          <boxGeometry args={[POST, HEIGHT, 0.04]} />
        </mesh>
      ))}
    </group>
  )
}
