import { BOARD, DEPTH, LIP, RAIL, shelves } from '@/shelf/slots'
import { type Point, Studs } from './details'
import { ROOM, SHELF } from './layout'
import { useMaterials } from './materials'

const HEIGHT = 3.05
const POST = 0.05
const LAMP = { y: 3.75, forward: 0.75 } as const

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
const bolts: Point[] = shelves.flatMap(({ top }) =>
  posts.map(([x, z]): Point => [x, top - BOARD / 2, z + Math.sign(z) * 0.022]),
)

export function Shelf() {
  const m = useMaterials()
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
      <group name="Shelf_Lamp" position={[0, LAMP.y, LAMP.forward]}>
        <mesh position-y={(ROOM.roof - LAMP.y) / 2} material={m.soot}>
          <cylinderGeometry args={[0.006, 0.006, ROOM.roof - LAMP.y, 6]} />
        </mesh>
        <mesh material={m.iron}>
          <coneGeometry args={[0.22, 0.18, 24, 1, true]} />
        </mesh>
        <mesh position-y={-0.06}>
          <sphereGeometry args={[0.045, 16, 12]} />
          <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
        </mesh>
        <pointLight
          name="Shelf_Light"
          position-y={-0.12}
          color="#ffb46e"
          intensity={11}
          distance={8}
          decay={2}
        />
      </group>
      {posts.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, HEIGHT / 2, z]} castShadow material={m.iron}>
          <boxGeometry args={[POST, HEIGHT, 0.04]} />
        </mesh>
      ))}
      {posts.map(([x, z]) => (
        <mesh key={`f${x}:${z}`} position={[x, 0.012, z]} receiveShadow material={m.iron}>
          <boxGeometry args={[POST + 0.05, 0.024, 0.09]} />
        </mesh>
      ))}
      <Studs points={bolts} material={m.iron} kind="bolt" size={0.012} facing="z" />
    </group>
  )
}
