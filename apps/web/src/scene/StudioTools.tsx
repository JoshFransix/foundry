import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { type ComponentRef, useEffect, useRef } from 'react'
import { useExperience } from '@/state/experience'
import { studio } from '@/theatre/studio'
import { walkCamera } from '@/theatre/walk'

const round = (n: number) => Math.round(n * 1000) / 1000

/** Dev only. F toggles a free camera, K writes its pose into the Walk camera at the playhead. */
export default function StudioTools() {
  const freeCamera = useExperience((s) => s.freeCamera)
  const camera = useThree((s) => s.camera)
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)

  useEffect(() => {
    if (!freeCamera || !controls.current) return
    const { target } = walkCamera.value
    controls.current.target.set(target.x, target.y, target.z)
    controls.current.update()
  }, [freeCamera])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, [contenteditable]')
      ) {
        return
      }
      const { freeCamera, setFreeCamera } = useExperience.getState()
      if (event.key === 'f') setFreeCamera(!freeCamera)
      if (event.key === 'k' && freeCamera && controls.current) {
        const p = camera.position
        const t = controls.current.target
        studio.transaction(({ set }) => {
          set(walkCamera.props.position, { x: round(p.x), y: round(p.y), z: round(p.z) })
          set(walkCamera.props.target, { x: round(t.x), y: round(t.y), z: round(t.z) })
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [camera])

  return freeCamera ? <OrbitControls ref={controls} makeDefault enableDamping /> : null
}
