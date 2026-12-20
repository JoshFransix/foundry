import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CubicBezierCurve3, type Mesh, Vector3 } from 'three'
import { rig } from '@/cast/rig'
import { lipAt } from './Crucible'
import { SLOT } from './layout'
import { useMaterials } from './materials'

/** The pour from the crucible lip into the flask, revealed head first and drained tail last. */
export function Stream() {
  const m = useMaterials()
  const mesh = useRef<Mesh>(null)
  const curve = useMemo(() => {
    const lip = lipAt(1)
    const slot = new Vector3(SLOT.x, SLOT.y, SLOT.z)
    return new CubicBezierCurve3(
      lip,
      lip.clone().add(new Vector3(0.09, 0.02, 0)),
      slot.clone().add(new Vector3(-0.03, 0.2, 0)),
      slot,
    )
  }, [])

  useFrame(() => {
    const head = Math.min(Math.max(rig.flow, 0), 1)
    const tail = Math.min(Math.max(rig.flow - 1, 0), 1)
    if (mesh.current) mesh.current.visible = head > tail + 0.001
    m.pour.uniforms.uHead.value = head
    m.pour.uniforms.uTail.value = tail
  })

  return (
    <mesh ref={mesh} name="Pour_Stream" visible={false} material={m.pour}>
      <tubeGeometry args={[curve, 48, 0.018, 10, false]} />
    </mesh>
  )
}
