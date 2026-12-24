import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  type BufferGeometry,
  CylinderGeometry,
  type InstancedMesh,
  type Material,
  Object3D,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'

export type Point = readonly [number, number, number]

interface StudsProps {
  points: readonly Point[]
  material: Material
  /** ring is a band around the y axis, for screw threads. */
  kind?: 'rivet' | 'bolt' | 'ring'
  size?: number
  /** Axis the heads face along; radial faces each one out from the y axis, as on a drum. */
  facing?: 'x' | 'y' | 'z' | 'radial'
}

function headGeometry(kind: StudsProps['kind'], size: number): BufferGeometry {
  if (kind === 'bolt') return new CylinderGeometry(size, size, size * 0.8, 6)
  if (kind === 'ring') return new TorusGeometry(size, size * 0.14, 4, 18).rotateX(Math.PI / 2)
  return new SphereGeometry(size, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2)
}

/** Many small heads in one draw call. Too small to matter for shadows, so they cast none. */
export function Studs({
  points,
  material,
  kind = 'rivet',
  size = 0.018,
  facing = 'y',
}: StudsProps) {
  const ref = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => headGeometry(kind, size), [kind, size])
  useEffect(() => () => geometry.dispose(), [geometry])

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const o = new Object3D()
    if (facing === 'x') o.rotation.z = -Math.PI / 2
    if (facing === 'z') o.rotation.x = Math.PI / 2
    const up = new Vector3(0, 1, 0)
    const out = new Vector3()
    points.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2])
      if (facing === 'radial')
        o.quaternion.setFromUnitVectors(up, out.set(p[0], 0, p[2]).normalize())
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [points, facing])

  return <instancedMesh ref={ref} args={[geometry, material, points.length]} />
}

export function around(radius: number, y: number, count: number, offset = 0): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = offset + (i / count) * Math.PI * 2
    return [Math.cos(a) * radius, y, Math.sin(a) * radius] as const
  })
}
