import type { Address } from 'viem'
import { create } from 'zustand'
import { type CastEvent, type CastState, idle, transition } from './machine'

interface CastStore {
  state: CastState
  /** Wallet that started the current cast; the stamp needs it before the receipt arrives. */
  caster: Address | null
  dispatch: (event: CastEvent) => void
  setCaster: (caster: Address | null) => void
}

export const useCastStore = create<CastStore>()((set) => ({
  state: idle,
  caster: null,
  dispatch: (event) => set((s) => ({ state: transition(s.state, event) })),
  setCaster: (caster) => set({ caster }),
}))
