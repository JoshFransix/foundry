import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, Mesh } from 'three'
import { rig } from '@/cast/rig'
import { type Point, Studs } from './details'
import { PRESS } from './layout'
import { useMaterials } from './materials'

const BASE = { w: 1.3, h: 0.75, d: 0.9 }
const CROWN_Y = 2.25
const BAR_Y = 2.95
const BAR = 2.6
const RAM = { up: 1.65, down: 1.07 }
const SCREW_Y = (CROWN_Y + BAR_Y) / 2 - 0.25
const SCREW_LENGTH = BAR_Y - CROWN_Y + 0.9
const POSTS = [-0.48, 0.48]

const BASE_BOLTS: Point[] = [-0.55, 0.55].flatMap((x) =>
  [-0.35, 0.35].map((z): Point => [x, BASE.h + 0.008, z]),
)
const CROWN_BOLTS: Point[] = POSTS.map((x): Point => [x, CROWN_Y + 0.168, 0])
const NUTS: Point[] = POSTS.map((x): Point => [x, BASE.h + 0.02, 0])
const THREAD: Point[] = Array.from({ length: 14 }, (_, i): Point => [
  0,
  SCREW_Y - SCREW_LENGTH / 2 + 0.12 + i * 0.065,
  0,
])

export function Press() {
  const m = useMaterials()
  const ram = useRef<Mesh>(null)
  const screw = useRef<Group>(null)

  useFrame(() => {
    const drop = (RAM.up - RAM.down) * rig.ram
    if (ram.current) ram.current.position.y = RAM.up - drop
    if (screw.current) {
      screw.current.position.y = -drop
      screw.current.rotation.y = rig.ram * Math.PI * 0.8
    }
  })

  return (
    <group name="Press" position={[...PRESS]}>
      <RoundedBox
        name="Press_Base"
        args={[BASE.w, BASE.h, BASE.d]}
        radius={0.035}
        smoothness={2}
        position-y={BASE.h / 2}
        castShadow
        receiveShadow
        material={m.iron}
      />
      <RoundedBox
        name="Press_Base_Foot"
        args={[BASE.w + 0.12, 0.08, BASE.d + 0.12]}
        radius={0.02}
        smoothness={2}
        position-y={0.04}
        receiveShadow
        material={m.iron}
      />
      <Studs points={BASE_BOLTS} material={m.iron} kind="bolt" size={0.03} />
      <Studs points={NUTS} material={m.iron} kind="bolt" size={0.11} />
      {POSTS.map((x) => (
        <mesh
          key={x}
          name="Press_Post"
          position={[x, (BASE.h + CROWN_Y) / 2, 0]}
          castShadow
          material={m.iron}
        >
          <cylinderGeometry args={[0.07, 0.08, CROWN_Y - BASE.h, 16]} />
        </mesh>
      ))}
      <RoundedBox
        name="Press_Crown"
        args={[BASE.w + 0.1, 0.32, 0.5]}
        radius={0.03}
        smoothness={2}
        position-y={CROWN_Y}
        castShadow
        material={m.iron}
      />
      <Studs points={CROWN_BOLTS} material={m.iron} kind="bolt" size={0.1} />
      <group ref={screw} name="Press_Screw_Rig">
        <mesh name="Press_Screw" position-y={SCREW_Y} castShadow material={m.iron}>
          <cylinderGeometry args={[0.055, 0.055, SCREW_LENGTH, 12]} />
        </mesh>
        <Studs points={THREAD} material={m.iron} kind="ring" size={0.056} />
        <group name="Press_Bar" position-y={BAR_Y}>
          <mesh name="Press_Hub" castShadow material={m.iron}>
            <cylinderGeometry args={[0.1, 0.1, 0.14, 6]} />
          </mesh>
          <mesh rotation-z={Math.PI / 2} castShadow material={m.iron}>
            <cylinderGeometry args={[0.035, 0.035, BAR, 12]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position-x={(s * BAR) / 2} castShadow material={m.iron}>
              <sphereGeometry args={[0.15, 20, 14]} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh name="Press_Die" position-y={BASE.h + 0.04} receiveShadow material={m.iron}>
        <cylinderGeometry args={[0.2, 0.22, 0.08, 28]} />
      </mesh>
      <mesh ref={ram} name="Press_Ram" position-y={RAM.up} castShadow material={m.iron}>
        <cylinderGeometry args={[0.16, 0.16, 0.42, 24]} />
        <mesh position-y={0.17} material={m.iron}>
          <cylinderGeometry args={[0.175, 0.175, 0.05, 24]} />
        </mesh>
        <mesh position-y={-0.19} material={m.iron}>
          <cylinderGeometry args={[0.17, 0.165, 0.04, 24]} />
        </mesh>
      </mesh>
    </group>
  )
}
