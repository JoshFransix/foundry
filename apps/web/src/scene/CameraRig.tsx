import { useFrame, useThree } from '@react-three/fiber'
import { val } from '@theatre/core'
import { useMemo, useRef } from 'react'
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import { rig } from '@/cast/rig'
import { useExperience } from '@/state/experience'
import { walkCamera, walkSheet } from '@/theatre/walk'

const SMOOTHING = 4
const HANDOVER = 2.2
// Shots are framed on the desktop stage; narrower stages widen the lens to keep the same width.
const FRAMED_ASPECT = 1.05

function fitFov(fov: number, aspect: number): number {
  if (aspect >= FRAMED_ASPECT) return fov
  const half = Math.tan((fov * MathUtils.DEG2RAD) / 2) * (FRAMED_ASPECT / aspect)
  return 2 * Math.atan(half) * MathUtils.RAD2DEG
}

interface CameraRigProps {
  /** Off while Studio owns the playhead. */
  followScroll: boolean
}

export function CameraRig({ followScroll }: CameraRigProps) {
  const camera = useThree((s) => s.camera as PerspectiveCamera)
  const playhead = useRef(0)
  const target = useMemo(() => new Vector3(), [])
  const handover = useRef(0)

  useFrame((_, delta) => {
    const { scroll, freeCamera } = useExperience.getState()
    if (freeCamera) return

    const dt = Math.min(delta, 0.1)
    if (followScroll) {
      const goal = scroll * val(walkSheet.sequence.pointer.length)
      if (Math.abs(goal - playhead.current) > 1e-4) {
        playhead.current = MathUtils.damp(playhead.current, goal, SMOOTHING, dt)
        walkSheet.sequence.position = playhead.current
      }
    }

    handover.current = MathUtils.damp(handover.current, rig.directing ? 1 : 0, HANDOVER, dt)
    const k = MathUtils.smootherstep(handover.current, 0, 1)

    const { position, target: t } = walkCamera.value
    camera.position.set(position.x, position.y, position.z)
    target.set(t.x, t.y, t.z)
    let lens = walkCamera.value.fov
    if (k > 1e-4) {
      camera.position.lerp(rig.camera.position, k)
      target.lerp(rig.camera.target, k)
      lens = MathUtils.lerp(lens, rig.camera.fov, k)
    }
    camera.lookAt(target)
    const fov = fitFov(lens, camera.aspect)
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
