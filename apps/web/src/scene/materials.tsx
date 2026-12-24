'use client'

import { useFrame } from '@react-three/fiber'
import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { createMolten } from './shaders/molten'
import { addEdgeWear } from './shaders/wear'

function createMaterials() {
  return {
    brick: new MeshStandardMaterial({ name: 'M_Brick', color: '#6a4532', roughness: 0.92 }),
    iron: addEdgeWear(
      new MeshStandardMaterial({
        name: 'M_Iron',
        color: '#4a443d',
        roughness: 0.48,
        metalness: 0.55,
      }),
    ),
    soot: new MeshStandardMaterial({ name: 'M_Soot', color: '#2a231d', roughness: 0.88 }),
    sand: new MeshStandardMaterial({ name: 'M_Sand', color: '#8a6e50', roughness: 1 }),
    bronze: new MeshStandardMaterial({
      name: 'M_Bronze',
      color: '#b07a45',
      roughness: 0.32,
      metalness: 0.85,
    }),
    furnace: createMolten({
      name: 'M_Furnace_Emissive',
      heat: 0.86,
      scale: 3,
      flow: 0.25,
      core: 1,
    }),
    molten: createMolten({ name: 'M_Molten', heat: 0.96, gain: 2.4, scale: 7, flow: 0.08 }),
    pour: createMolten({
      name: 'M_Pour',
      heat: 0.97,
      gain: 2.8,
      scale: 5,
      flow: 2.4,
      stream: true,
    }),
    window: new MeshBasicMaterial({ name: 'M_Window', color: '#1a222c', side: DoubleSide }),
  }
}

export type FoundryMaterials = ReturnType<typeof createMaterials>

const MaterialsContext = createContext<FoundryMaterials | null>(null)

export function MaterialsProvider({ children }: { children: ReactNode }) {
  const materials = useMemo(() => createMaterials(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    materials.furnace.uniforms.uTime.value = t
    materials.molten.uniforms.uTime.value = t
    materials.pour.uniforms.uTime.value = t
  })
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])
  return <MaterialsContext value={materials}>{children}</MaterialsContext>
}

export function useMaterials(): FoundryMaterials {
  const materials = useContext(MaterialsContext)
  if (!materials) throw new Error('useMaterials needs a MaterialsProvider')
  return materials
}
