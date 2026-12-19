'use client'

import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { Color, MeshStandardMaterial } from 'three'

function createMaterials() {
  return {
    brick: new MeshStandardMaterial({ name: 'M_Brick', color: '#3b2b22', roughness: 0.95 }),
    iron: new MeshStandardMaterial({
      name: 'M_Iron',
      color: '#2a2622',
      roughness: 0.55,
      metalness: 0.35,
    }),
    soot: new MeshStandardMaterial({ name: 'M_Soot', color: '#14110f', roughness: 1 }),
    sand: new MeshStandardMaterial({ name: 'M_Sand', color: '#4d3d2d', roughness: 1 }),
    bronze: new MeshStandardMaterial({
      name: 'M_Bronze',
      color: '#a06c3c',
      roughness: 0.35,
      metalness: 0.6,
    }),
    furnace: new MeshStandardMaterial({
      name: 'M_Furnace_Emissive',
      color: '#000000',
      emissive: new Color('#ff5a14'),
      emissiveIntensity: 5,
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
