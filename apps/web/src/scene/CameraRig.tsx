import { useFrame, useThree } from '@react-three/fiber'
import { val } from '@theatre/core'
import { useMemo, useRef } from 'react'
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import { useExperience } from '@/state/experience'
import { walkCamera, walkSheet } from '@/theatre/walk'

const SMOOTHING = 4

interface CameraRigProps {
  /** Off while Studio owns the playhead. */
  followScroll: boolean
}

export function CameraRig({ followScroll }: CameraRigProps) {
  const camera = useThree((s) => s.camera as PerspectiveCamera)
  const playhead = useRef(0)
  const target = useMemo(() => new Vector3(), [])

  useFrame((_, delta) => {
    const { scroll, freeCamera } = useExperience.getState()
    if (freeCamera) return

    if (followScroll) {
      const goal = scroll * val(walkSheet.sequence.pointer.length)
      if (Math.abs(goal - playhead.current) > 1e-4) {
        playhead.current = MathUtils.damp(playhead.current, goal, SMOOTHING, Math.min(delta, 0.1))
        walkSheet.sequence.position = playhead.current
      }
    }

    const { position, target: t, fov } = walkCamera.value
    camera.position.set(position.x, position.y, position.z)
    camera.lookAt(target.set(t.x, t.y, t.z))
    if (camera.fov !== fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
