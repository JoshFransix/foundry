import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, type Mesh, MeshStandardMaterial } from 'three'
import { rig } from '@/cast/rig'
import { useCastStore } from '@/cast/store'
import { createCastMetal } from './shaders/castMetal'
import { createStampTexture } from './stampTexture'

const RADIUS = 0.16
const HEIGHT = 0.03

/** The coin being cast. It fills the flask, cools, takes the stamp and rides out to the shelf. */
export function Piece() {
  const group = useRef<Group>(null)
  const body = useRef<Mesh>(null)
  const metal = useMemo(() => createCastMetal(), [])
  const ink = useMemo(
    () =>
      new MeshStandardMaterial({
        name: 'M_Stamp_Ink',
        color: '#3b2413',
        roughness: 0.85,
        metalness: 0.3,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    [],
  )

  const tokenId = useCastStore((s) => (s.state.status === 'confirmed' ? s.state.tokenId : null))
  const caster = useCastStore((s) => s.caster)

  useEffect(() => {
    if (tokenId === null || !caster) return
    const texture = createStampTexture(tokenId, caster)
    ink.alphaMap = texture
    ink.needsUpdate = true
    return () => {
      ink.alphaMap = null
      texture.dispose()
    }
  }, [tokenId, caster, ink])

  useEffect(
    () => () => {
      metal.dispose()
      ink.dispose()
    },
    [metal, ink],
  )

  useFrame(({ clock }) => {
    const g = group.current
    if (!g || !body.current) return
    const fill = rig.fill
    g.visible = fill > 0.001
    if (!g.visible) return
    g.position.copy(rig.piece)
    g.position.y -= (HEIGHT / 2) * (1 - fill)
    g.rotation.x = rig.turn * (Math.PI / 2) - rig.lean
    body.current.scale.y = Math.max(fill, 0.02)

    const u = metal.userData.uniforms
    u.uTime.value = clock.elapsedTime
    u.uHeat.value = rig.heat
    u.uCrack.value = rig.crack
    ink.opacity = ink.alphaMap ? rig.reveal : 0
  })

  return (
    <group ref={group} name="Cast_Piece" visible={false}>
      <mesh ref={body} castShadow material={metal}>
        <cylinderGeometry args={[RADIUS, RADIUS, HEIGHT, 48]} />
      </mesh>
      <mesh
        name="Cast_Stamp"
        position-y={HEIGHT / 2 + 0.0005}
        rotation-x={-Math.PI / 2}
        material={ink}
      >
        <circleGeometry args={[RADIUS, 48]} />
      </mesh>
    </group>
  )
}
