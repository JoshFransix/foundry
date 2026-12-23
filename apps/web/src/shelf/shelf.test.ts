import { beforeEach, describe, expect, it } from 'vitest'
import { SHELF } from '@/scene/layout'
import { CAPACITY, COIN, shelves, slotOf, slots } from './slots'
import { type ShelfCast, useShelf } from './store'

const caster = '0x00000000000000000000000000000000000000a1'
const cast = (id: number): ShelfCast => ({ tokenId: BigInt(id), caster, mould: 1 })
const ids = () => useShelf.getState().casts.map((c) => Number(c.tokenId))
const motions = () =>
  useShelf.getState().motions.map((m) => `${m.kind}:${m.cast.tokenId.toString()}`)

describe('shelf slots', () => {
  it('has one slot per cast it shows, all on the shelf', () => {
    expect(slots).toHaveLength(CAPACITY)
    for (const slot of slots) {
      expect(slot.x - COIN.radius).toBeGreaterThan(SHELF.from)
      expect(slot.x + COIN.radius).toBeLessThan(SHELF.to)
    }
  })

  it('never lets two coins on a row touch', () => {
    const heights = [...new Set(slots.map((s) => s.y))]
    expect(heights).toHaveLength(shelves.length)
    for (const y of heights) {
      const row = slots.filter((s) => s.y === y).map((s) => s.x)
      for (let i = 1; i < row.length; i++) {
        expect(row[i]! - row[i - 1]!).toBeGreaterThan(COIN.radius * 2)
      }
    }
  })

  it('fills from the first slot and wraps after a full shelf', () => {
    expect(slotOf(1n)).toBe(0)
    expect(slotOf(BigInt(CAPACITY))).toBe(CAPACITY - 1)
    expect(slotOf(BigInt(CAPACITY + 1))).toBe(0)
  })
})

describe('shelf store', () => {
  beforeEach(() => useShelf.setState({ casts: [], motions: [], held: [] }))

  it('keeps the newest cast per slot, newest first', () => {
    useShelf.getState().seed([cast(1), cast(2), cast(CAPACITY + 1)])
    expect(ids()).toEqual([CAPACITY + 1, 2])
  })

  it('drops a new cast in and pushes the old one off its slot', () => {
    useShelf.getState().seed([cast(1), cast(2)])
    useShelf.getState().arrive(cast(CAPACITY + 1))
    expect(ids()).toEqual([CAPACITY + 1, 2])
    expect(motions()).toEqual(['evict:1', `drop:${CAPACITY + 1}`])
  })

  it('ignores a cast it already has, and one older than its slot', () => {
    useShelf.getState().seed([cast(2), cast(CAPACITY + 1)])
    useShelf.getState().arrive(cast(2))
    useShelf.getState().arrive(cast(1))
    expect(ids()).toEqual([CAPACITY + 1, 2])
    expect(motions()).toEqual([])
  })

  it('holds a slot for the poured cast and places it without a drop', () => {
    useShelf.getState().seed([cast(1)])
    useShelf.getState().hold(BigInt(CAPACITY + 1))
    expect(ids()).toEqual([])
    expect(motions()).toEqual(['evict:1'])

    useShelf.getState().arrive(cast(CAPACITY + 1))
    expect(motions()).toEqual(['evict:1'])

    useShelf.getState().place(cast(CAPACITY + 1))
    expect(ids()).toEqual([CAPACITY + 1])
    expect(useShelf.getState().held).toEqual([])
  })
})
