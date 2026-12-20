import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, Mesh } from 'three'
import { rig } from '@/cast/rig'
import { PRESS } from './layout'
import { useMaterials } from './materials'

const BASE = { w: 1.3, h: 0.75, d: 0.9 }
const CROWN_Y = 2.25
const BAR_Y = 2.95
const BAR = 2.6
const RAM = { up: 1.65, down: 1.07 }
const SCREW_Y = (CROWN_Y + BAR_Y) / 2 - 0.25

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
      <mesh name="Press_Base" position-y={BASE.h / 2} castShadow receiveShadow material={m.iron}>
        <boxGeometry args={[BASE.w, BASE.h, BASE.d]} />
      </mesh>
      {[-0.48, 0.48].map((x) => (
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
      <mesh name="Press_Crown" position-y={CROWN_Y} castShadow material={m.iron}>
        <boxGeometry args={[BASE.w + 0.1, 0.32, 0.5]} />
      </mesh>
      <group ref={screw} name="Press_Screw_Rig">
        <mesh name="Press_Screw" position-y={SCREW_Y} castShadow material={m.iron}>
          <cylinderGeometry args={[0.055, 0.055, BAR_Y - CROWN_Y + 0.9, 12]} />
        </mesh>
        <group name="Press_Bar" position-y={BAR_Y}>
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
      </mesh>
    </group>
  )
}
