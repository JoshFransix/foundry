'use client'

import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { Color, DoubleSide, MeshStandardMaterial } from 'three'

function createMaterials() {
  return {
    brick: new MeshStandardMaterial({ name: 'M_Brick', color: '#6a4532', roughness: 0.92 }),
    iron: new MeshStandardMaterial({
      name: 'M_Iron',
      color: '#4a443d',
      roughness: 0.48,
      metalness: 0.55,
    }),
    soot: new MeshStandardMaterial({ name: 'M_Soot', color: '#2a231d', roughness: 0.88 }),
    sand: new MeshStandardMaterial({ name: 'M_Sand', color: '#8a6e50', roughness: 1 }),
    bronze: new MeshStandardMaterial({
      name: 'M_Bronze',
      color: '#b07a45',
      roughness: 0.32,
      metalness: 0.85,
    }),
    furnace: new MeshStandardMaterial({
      name: 'M_Furnace_Emissive',
      color: '#000000',
      emissive: new Color('#ff5a14'),
      emissiveIntensity: 5,
    }),
    molten: new MeshStandardMaterial({
      name: 'M_Molten',
      color: '#000000',
      emissive: new Color('#ff9a3c'),
      emissiveIntensity: 3,
    }),
    window: new MeshStandardMaterial({
      name: 'M_Window',
      color: '#000000',
      emissive: new Color('#5d6f82'),
      emissiveIntensity: 0.35,
      side: DoubleSide,
    }),
  }
}

export type FoundryMaterials = ReturnType<typeof createMaterials>

const MaterialsContext = createContext<FoundryMaterials | null>(null)

export function MaterialsProvider({ children }: { children: ReactNode }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials])
  return <MaterialsContext value={materials}>{children}</MaterialsContext>
}

export function useMaterials(): FoundryMaterials {
  const materials = useContext(MaterialsContext)
  if (!materials) throw new Error('useMaterials needs a MaterialsProvider')
  return materials
}
