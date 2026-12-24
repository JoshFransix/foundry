import type { MouldId } from '@foundry/chain'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { type Group, type Mesh, MeshStandardMaterial } from 'three'
import { rig } from '@/cast/rig'
import { useCastStore } from '@/cast/store'
import { createPieceGeometry, THICKNESS } from './pieces'
import { createCastMetal } from './shaders/castMetal'
import { createStampTexture } from './stampTexture'

const COIN: MouldId = 1

/** The piece being cast. It fills the flask, cools, takes the stamp and rides out to the shelf. */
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
  const active = useCastStore((s) => (s.state.status === 'idle' ? null : s.state.mould))
  // Keeps the last mould after the cast settles, so the piece doesn't change shape as it hands over.
  const [mould, setMould] = useState<MouldId>(COIN)
  if (active !== null && active !== mould) setMould(active)

  const geometry = useMemo(() => createPieceGeometry(mould), [mould])
  useEffect(
    () => () => {
      geometry.body.dispose()
      geometry.face.dispose()
    },
    [geometry],
  )

  useEffect(() => {
    if (tokenId === null || !caster) return
    const texture = createStampTexture(tokenId, caster, mould)
    ink.alphaMap = texture
    ink.needsUpdate = true
    return () => {
      ink.alphaMap = null
      texture.dispose()
    }
  }, [tokenId, caster, mould, ink])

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
    g.position.y -= (THICKNESS / 2) * (1 - fill)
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
      <mesh ref={body} castShadow geometry={geometry.body} material={metal} />
      <mesh
        name="Cast_Stamp"
        position-y={THICKNESS / 2 + 0.0005}
        geometry={geometry.face}
        material={ink}
      />
    </group>
  )
}
