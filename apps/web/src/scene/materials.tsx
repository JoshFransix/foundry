'use client'

import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'
import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three'

export const FURNACE_GLOW = new Color('#c4360a')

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
    // Glow is unlit and skips tone mapping, so it shows exactly the colour picked here.
    furnace: new MeshBasicMaterial({
      name: 'M_Furnace_Emissive',
      color: FURNACE_GLOW.clone(),
      toneMapped: false,
    }),
    molten: new MeshBasicMaterial({
      name: 'M_Molten',
      color: '#ff8a2a',
      toneMapped: false,
    }),
    window: new MeshBasicMaterial({
      name: 'M_Window',
      color: '#252c35',
      toneMapped: false,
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
