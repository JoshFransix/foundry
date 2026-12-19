import { beforeEach, describe, expect, it } from 'vitest'
import { FakeChain, mint, transfer } from '../testing/fake-chain'
import { MemoryStore } from '../testing/memory-store'
import { Follower, type FollowerOptions, type Step } from './follower'

const alice = '0x00000000000000000000000000000000000a11ce'
const bob = '0x0000000000000000000000000000000000000b0b'
const carol = '0x00000000000000000000000000000000000ca201'

const defaults: FollowerOptions = { startBlock: 1n, confirmations: 2, range: 10n, checkpoints: 16 }

async function drain(follower: Follower, limit = 100): Promise<Step[]> {
  const steps: Step[] = []
  for (let i = 0; i < limit; i++) {
    const step = await follower.step()
    steps.push(step)
    if (step.kind === 'idle') return steps
  }
  throw new Error('follower never went idle')
}

describe('Follower', () => {
  let chain: FakeChain
  let store: MemoryStore

  beforeEach(() => {
    chain = new FakeChain()
    store = new MemoryStore()
  })

  const follower = (options: Partial<FollowerOptions> = {}) =>
    new Follower(chain, store, { ...defaults, ...options })

  it('ingests casts up to the confirmed head only', async () => {
    chain.mine(1).mine(1, mint(1n, alice)).mine(1, mint(2n, bob)).mine(2)

    await drain(follower())

    expect(chain.tip).toBe(5n)
    expect(await store.cursor()).toMatchObject({ number: 3n })
    expect([...store.casts.keys()]).toEqual([1n, 2n])
    expect(store.casts.get(1n)).toMatchObject({ caster: alice, owner: alice, mould: 1 })
    expect(store.casts.get(2n)?.castAt).toEqual(new Date((1_766_000_000 + 3 * 2) * 1000))
  })

  it('holds back blocks inside the confirmation depth', async () => {
    chain.mine(3)
    chain.mine(1, mint(1n, alice))

    await drain(follower({ confirmations: 1 }))
    expect(store.casts.size).toBe(0)

    chain.mine(1)
    await drain(follower({ confirmations: 1 }))
    expect(store.casts.size).toBe(1)
  })

  it('reads in chunks of the configured range', async () => {
    chain.mine(40)
    const steps = await drain(follower({ range: 10n, confirmations: 0 }))

    const advanced = steps.filter((s) => s.kind === 'advanced')
    expect(advanced.map((s) => s.cursor)).toEqual([10n, 20n, 30n, 40n])
    expect(advanced.slice(0, -1).every((s) => s.kind === 'advanced' && s.behind)).toBe(true)
  })

  it('starts at the deploy block', async () => {
    chain.mine(1, mint(9n, carol)).mine(5)
    await drain(follower({ startBlock: 3n, confirmations: 0 }))
    expect(store.casts.size).toBe(0)
    expect((await store.checkpoints()).at(-1)?.number).toBeGreaterThanOrEqual(3n)
  })

  it('tracks owners across transfers in later batches', async () => {
    chain.mine(1, mint(1n, alice)).mine(3)
    await drain(follower({ confirmations: 0 }))

    chain.mine(1, [transfer(1n, alice, bob)]).mine(1, [transfer(1n, bob, carol)])
    await drain(follower({ confirmations: 0 }))

    expect(store.owner(1n)).toBe(carol)
    expect(store.transfers).toHaveLength(3)
  })

  it('sets the owner directly when mint and transfer share a batch', async () => {
    chain.mine(1, [...mint(1n, alice), transfer(1n, alice, bob)]).mine(2)
    await drain(follower({ confirmations: 0 }))
    expect(store.casts.get(1n)).toMatchObject({ caster: alice, owner: bob })
  })

  it('rewinds to the fork point and picks up the new branch', async () => {
    const f = follower({ confirmations: 0, range: 2n })
    chain.mine(1, mint(1n, alice)).mine(1).mine(1, mint(2n, bob)).mine(1)
    await drain(f)
    expect([...store.casts.keys()]).toEqual([1n, 2n])

    chain.reorg(3n, 'fork', [mint(2n, carol)])
    const steps = await drain(f)

    expect(steps[0]).toMatchObject({ kind: 'rewound', cursor: 2n, depth: 2n })
    expect(store.casts.get(2n)).toMatchObject({ caster: carol })
    expect(store.casts.get(1n)).toMatchObject({ caster: alice })
    expect(await store.cursor()).toMatchObject({ number: 4n })
  })

  it('restores the previous owner when a transfer is reorged out', async () => {
    const f = follower({ confirmations: 0, range: 1n })
    chain.mine(1, mint(1n, alice)).mine(1)
    await drain(f)
    chain.mine(1, [transfer(1n, alice, bob)])
    await drain(f)
    expect(store.owner(1n)).toBe(bob)

    chain.reorg(3n, 'fork')
    await drain(f)
    expect(store.owner(1n)).toBe(alice)
    expect(store.transfers).toHaveLength(1)
  })

  it('notices a reorg that lands exactly one block past the cursor', async () => {
    const f = follower({ confirmations: 0, range: 1n })
    chain.mine(3)
    await drain(f)
    const before = await store.cursor()

    chain.reorg(3n, 'fork').mine(1, [], 'fork')
    const steps = await drain(f)

    expect(steps[0]?.kind).toBe('rewound')
    expect((await store.cursor())?.hash).not.toBe(before?.hash)
  })

  it('resyncs from the deploy block when the reorg is deeper than every checkpoint', async () => {
    const f = follower({ confirmations: 0, range: 1n, checkpoints: 3 })
    chain.mine(1, mint(1n, alice)).mine(6)
    await drain(f)
    expect(store.headers).toHaveLength(3)

    chain.reorg(1n, 'deep', [mint(1n, bob)])
    const steps = await drain(f)

    expect(steps[0]).toMatchObject({ kind: 'rewound', cursor: 0n })
    expect(store.casts.get(1n)).toMatchObject({ caster: bob })
  })

  it('reports stale when the tip block changed between reads', async () => {
    chain.mine(1).mine(1, mint(1n, alice))
    const f = follower({ confirmations: 0 })
    const originalHeader = chain.header.bind(chain)
    let swapped = false
    chain.header = async (n) => {
      const h = await originalHeader(n)
      if (!swapped && n === chain.tip) {
        swapped = true
        chain.reorg(chain.tip, 'race', [mint(1n, alice)])
      }
      return h
    }

    const step = await f.step()
    expect(step.kind).toBe('stale')
    expect(store.casts.size).toBe(0)
  })
})
