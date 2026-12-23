import type { Address } from 'viem'
import { create } from 'zustand'
import { CAPACITY, slotOf } from './slots'

export interface ShelfCast {
  tokenId: bigint
  caster: Address
  mould: number
  castAt?: string
  txHash?: string
}

/** A coin in motion: a new one dropping into its slot, or an old one being pushed off. */
export interface Motion {
  kind: 'drop' | 'evict'
  cast: ShelfCast
}

interface ShelfState {
  /** Newest first, at most one per slot. */
  casts: ShelfCast[]
  motions: Motion[]
  /** Slots held for the cast the visitor is pouring, which arrives by hand rather than by drop. */
  held: bigint[]
  seed: (list: ShelfCast[]) => void
  /** After a reorg: the indexer's list wins outright, since casts may have been dropped. */
  reset: (list: ShelfCast[]) => void
  arrive: (cast: ShelfCast) => void
  hold: (tokenId: bigint) => void
  place: (cast: ShelfCast) => void
  unhold: (tokenId: bigint) => void
  settle: (motion: Motion) => void
}

const newestFirst = (a: ShelfCast, b: ShelfCast) => (a.tokenId < b.tokenId ? 1 : -1)

function merge(current: ShelfCast[], incoming: ShelfCast[]): ShelfCast[] {
  const byId = new Map(current.map((c) => [c.tokenId, c]))
  for (const cast of incoming) byId.set(cast.tokenId, { ...byId.get(cast.tokenId), ...cast })
  const bySlot = new Map<number, ShelfCast>()
  for (const cast of [...byId.values()].sort(newestFirst)) {
    const slot = slotOf(cast.tokenId)
    if (!bySlot.has(slot)) bySlot.set(slot, cast)
  }
  return [...bySlot.values()].sort(newestFirst).slice(0, CAPACITY)
}

function occupant(casts: ShelfCast[], tokenId: bigint): ShelfCast | undefined {
  const slot = slotOf(tokenId)
  return casts.find((c) => c.tokenId !== tokenId && slotOf(c.tokenId) === slot)
}

export const useShelf = create<ShelfState>()((set, get) => ({
  casts: [],
  motions: [],
  held: [],

  seed: (list) => set((s) => ({ casts: merge(s.casts, list) })),

  reset: (list) =>
    set((s) => ({ casts: merge([], list).filter((c) => !s.held.includes(c.tokenId)) })),

  arrive: (cast) => {
    const s = get()
    if (s.held.includes(cast.tokenId)) return
    const known = s.casts.find((c) => c.tokenId === cast.tokenId)
    if (known) {
      set({ casts: merge(s.casts, [cast]) })
      return
    }
    const old = occupant(s.casts, cast.tokenId)
    if (old && old.tokenId > cast.tokenId) return
    set({
      casts: merge(
        s.casts.filter((c) => c !== old),
        [cast],
      ),
      motions: [
        ...s.motions,
        ...(old ? [{ kind: 'evict' as const, cast: old }] : []),
        { kind: 'drop', cast },
      ],
    })
  },

  hold: (tokenId) => {
    const s = get()
    const old = occupant(s.casts, tokenId)
    set({
      held: [...s.held, tokenId],
      casts: s.casts.filter((c) => c !== old && c.tokenId !== tokenId),
      motions: old ? [...s.motions, { kind: 'evict', cast: old }] : s.motions,
    })
  },

  place: (cast) =>
    set((s) => ({
      held: s.held.filter((id) => id !== cast.tokenId),
      casts: merge(s.casts, [cast]),
    })),

  unhold: (tokenId) => set((s) => ({ held: s.held.filter((id) => id !== tokenId) })),

  settle: (motion) => set((s) => ({ motions: s.motions.filter((m) => m !== motion) })),
}))
