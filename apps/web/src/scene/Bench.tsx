import { RoundedBox } from '@react-three/drei'
import { type Point, Studs } from './details'
import { BENCH, FLASK_HEIGHT } from './layout'
import { useMaterials } from './materials'

const SIZE = { w: 1.8, d: 0.9, plate: 0.08 }
const LEGS = [
  [-0.82, -0.38],
  [0.82, -0.38],
  [-0.82, 0.38],
  [0.82, 0.38],
] as const
const FLASK = { w: 0.62, h: FLASK_HEIGHT, wall: 0.04 }

const TOP_BOLTS: Point[] = LEGS.map(([x, z]): Point => [x, BENCH.top + 0.006, z])
const CORNERS = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx, sz] as const))

export function Bench() {
  const m = useMaterials()
  const flaskY = BENCH.top + FLASK.h / 2
  return (
    <group name="Casting_Bench" position={[BENCH.x, 0, BENCH.z]}>
      <RoundedBox
        name="Casting_Bench_Top"
        args={[SIZE.w, SIZE.plate, SIZE.d]}
        radius={0.02}
        smoothness={2}
        position-y={BENCH.top - SIZE.plate / 2}
        castShadow
        receiveShadow
        material={m.iron}
      />
      <Studs points={TOP_BOLTS} material={m.iron} kind="bolt" size={0.025} />
      {LEGS.map(([x, z]) => (
        <mesh
          key={`${x}${z}`}
          position={[x, (BENCH.top - SIZE.plate) / 2, z]}
          castShadow
          material={m.iron}
        >
          <boxGeometry args={[0.08, BENCH.top - SIZE.plate, 0.08]} />
        </mesh>
      ))}
      {LEGS.map(([x, z]) => (
        <mesh key={`f${x}${z}`} position={[x, 0.015, z]} receiveShadow material={m.iron}>
          <boxGeometry args={[0.14, 0.03, 0.14]} />
        </mesh>
      ))}
      <mesh position-y={0.22} castShadow receiveShadow material={m.iron}>
        <boxGeometry args={[SIZE.w - 0.1, 0.04, SIZE.d - 0.1]} />
      </mesh>

      <group name="Casting_Flask" position={[BENCH.slotX, flaskY, 0]}>
        <mesh position-y={-0.01} receiveShadow material={m.sand}>
          <boxGeometry args={[FLASK.w - FLASK.wall, FLASK.h - 0.02, FLASK.w - FLASK.wall]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh
            key={`x${s}`}
            position-x={(s * (FLASK.w - FLASK.wall)) / 2}
            castShadow
            receiveShadow
            material={m.iron}
          >
            <boxGeometry args={[FLASK.wall, FLASK.h, FLASK.w]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh
            key={`z${s}`}
            position-z={(s * (FLASK.w - FLASK.wall)) / 2}
            castShadow
            receiveShadow
            material={m.iron}
          >
            <boxGeometry args={[FLASK.w, FLASK.h, FLASK.wall]} />
          </mesh>
        ))}
        {CORNERS.map(([sx, sz]) => (
          <mesh
            key={`c${sx}${sz}`}
            position={[(sx * FLASK.w) / 2, 0, (sz * FLASK.w) / 2]}
            castShadow
            material={m.iron}
          >
            <boxGeometry args={[0.06, FLASK.h + 0.02, 0.06]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh
            key={`h${s}`}
            name="Casting_Flask_Handle"
            position-x={s * (FLASK.w / 2 + 0.06)}
            rotation-y={Math.PI / 2}
            castShadow
            material={m.iron}
          >
            <torusGeometry args={[0.07, 0.014, 6, 16, Math.PI]} />
          </mesh>
        ))}
      </group>
      <object3D name="Casting_Bench_Slot" position={[BENCH.slotX, BENCH.top + FLASK.h, 0]} />
    </group>
  )
}
