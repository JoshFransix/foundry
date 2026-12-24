import { val } from '@theatre/core'
import { Vector3 } from 'three'
import { slotOf, slots } from '@/shelf/slots'
import { useShelf } from '@/shelf/store'
import { play as cue } from '@/sound/sound'
import {
  castSheets,
  type CastSheetKey,
  crack,
  POUR_RAISED,
  shelve,
  STAMP_HIT,
} from '@/theatre/cast'
import type { CastState } from './machine'
import { resetRig, rig, syncRig } from './rig'
import { useCastStore } from './store'

const RELEASE_DELAY = 1200

const sequence = (key: CastSheetKey) => castSheets[key].sheet.sequence
const length = (key: CastSheetKey) => val(sequence(key).pointer.length)
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Where the Shelve sheet leaves the piece, read from the sheet so Studio edits carry through. */
function shelveEnd(): Vector3 {
  const s = sequence('shelve')
  const keep = s.position
  s.position = length('shelve')
  const { x, y, z } = shelve.piece.value.position
  s.position = keep
  return new Vector3(x, y, z)
}

function crackFrom(): NonNullable<typeof rig.crackFrom> {
  const s = sequence('crack')
  const keep = s.position
  s.position = 0
  const { position, target, fov } = crack.camera.value
  s.position = keep
  return {
    position: rig.camera.position.clone().sub(new Vector3(position.x, position.y, position.z)),
    target: rig.camera.target.clone().sub(new Vector3(target.x, target.y, target.z)),
    fov: rig.camera.fov - fov,
  }
}

/**
 * Turns transaction states into sheet playback. Steps queue in order, so a receipt that lands while
 * the metal is still pouring waits for the pour and the cooling to finish before the stamp comes down.
 */
export function startDirector(): () => void {
  let queue = Promise.resolve()
  let run = 0

  const enqueue = (id: number, step: () => Promise<unknown>) => {
    queue = queue
      .then(async () => {
        if (id === run) await step()
      })
      .catch(() => undefined)
  }

  const playSheet = async (key: CastSheetKey, from: number, to: number) => {
    rig.current = key
    const s = sequence(key)
    s.position = from
    await s.play({ range: [from, to] })
    // A slow frame can skip a sheet's last values, so commit them before the next sheet takes over.
    syncRig()
  }

  const release = async () => {
    await wait(RELEASE_DELAY)
    rig.directing = false
  }

  const onChange = (state: CastState, prev: CastState) => {
    if (state.status === prev.status) return

    if (state.status === 'signing') {
      const id = ++run
      queue = Promise.resolve()
      for (const key of Object.keys(castSheets) as CastSheetKey[]) sequence(key).pause()
      resetRig()
      rig.directing = true
      enqueue(id, () => playSheet('pour', 0, POUR_RAISED))
      return
    }

    const id = run
    if (state.status === 'pending') {
      enqueue(id, async () => {
        void cue('pour')
        await playSheet('pour', POUR_RAISED, length('pour'))
      })
      enqueue(id, async () => {
        if (useCastStore.getState().state.status === 'failed') return
        void cue('hiss')
        await playSheet('cool', 0, length('cool'))
      })
    } else if (state.status === 'confirmed') {
      const { tokenId, mould, hash } = state
      const slot = slots[slotOf(tokenId)]!
      rig.landing = new Vector3(slot.x, slot.y, slot.z).sub(shelveEnd())
      useShelf.getState().hold(tokenId)

      enqueue(id, async () => {
        setTimeout(() => void cue('stamp'), STAMP_HIT * 1000)
        await playSheet('stamp', 0, length('stamp'))
      })
      enqueue(id, () => {
        rig.landingHeat = rig.heat
        return playSheet('shelve', 0, length('shelve'))
      })
      enqueue(id, async () => {
        // The piece now sits exactly where the shelf draws this token, so the two swap unseen.
        const caster = useCastStore.getState().caster
        rig.landing = null
        if (!caster) {
          useShelf.getState().unhold(tokenId)
          return
        }
        useShelf.getState().place({ tokenId, caster, mould, txHash: hash })
        rig.fill = 0
      })
      enqueue(id, release)
    } else if (state.status === 'failed' && prev.status === 'signing') {
      enqueue(id, async () => {
        const s = sequence('pour')
        rig.current = 'pour'
        await s.play({ range: [0, Math.max(s.position, 0.01)], direction: 'reverse' })
        syncRig()
      })
      enqueue(id, release)
    } else if (state.status === 'failed' && prev.status === 'pending') {
      sequence('cool').pause()
      enqueue(id, async () => {
        rig.crackFrom = crackFrom()
        void cue('crack')
        await playSheet('crack', 0, length('crack'))
      })
      enqueue(id, release)
    }
  }

  const unsubscribe = useCastStore.subscribe((s, p) => onChange(s.state, p.state))
  return () => {
    run++
    unsubscribe()
  }
}
