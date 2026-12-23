import { create } from 'zustand'
import type { Tier } from '@/tier/tier'

interface ExperienceState {
  tier: Tier | null
  /** Set by ?tier=, which the frame rate monitor then leaves alone. */
  tierPinned: boolean
  coarsePointer: boolean
  /** Scroll progress through the story, 0 to 1. Read in frame loops with getState(), not subscribed. */
  scroll: number
  loaded: number
  ready: boolean
  /** Dev only: Studio free camera has taken over from the Walk sheet. */
  freeCamera: boolean
  /** Null until the client has checked for ?studio. */
  studio: boolean | null
  setTier: (tier: Tier, coarsePointer?: boolean, pinned?: boolean) => void
  setScroll: (scroll: number) => void
  setLoaded: (loaded: number) => void
  setReady: () => void
  setFreeCamera: (freeCamera: boolean) => void
  setStudio: (studio: boolean) => void
}

export const useExperience = create<ExperienceState>()((set) => ({
  tier: null,
  tierPinned: false,
  coarsePointer: false,
  scroll: 0,
  loaded: 0,
  ready: false,
  freeCamera: false,
  studio: null,
  setTier: (tier, coarsePointer, pinned) =>
    set((s) => ({
      tier,
      coarsePointer: coarsePointer ?? s.coarsePointer,
      tierPinned: pinned ?? s.tierPinned,
    })),
  setScroll: (scroll) => set({ scroll }),
  setLoaded: (loaded) => set({ loaded }),
  setReady: () => set({ ready: true, loaded: 1 }),
  setFreeCamera: (freeCamera) => set({ freeCamera }),
  setStudio: (studio) => set({ studio }),
}))
