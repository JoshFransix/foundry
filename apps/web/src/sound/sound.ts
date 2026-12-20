import type { Howl } from 'howler'
import { create } from 'zustand'

export type Cue = 'furnace' | 'pour' | 'hiss' | 'stamp' | 'crack'

const SOUND_KEY = 'foundry-sound'
const LOOPS: ReadonlySet<Cue> = new Set(['furnace'])
const VOLUME: Record<Cue, number> = { furnace: 0.35, pour: 0.7, hiss: 0.5, stamp: 0.8, crack: 0.8 }

interface SoundState {
  on: boolean
  setOn: (on: boolean) => void
}

export const useSound = create<SoundState>()((set) => ({
  on: false,
  setOn: (on) => {
    set({ on })
    try {
      localStorage.setItem(SOUND_KEY, on ? '1' : '0')
    } catch {
      // Storage can be blocked; the choice still holds for this visit.
    }
    if (on) void play('furnace')
    else stopAll()
  },
}))

let howls: Map<Cue, Howl> | null = null

// Howler stays out of the first load and is only fetched once someone turns sound on.
async function load(): Promise<Map<Cue, Howl>> {
  if (howls) return howls
  const { Howl } = await import('howler')
  const cues: Cue[] = ['furnace', 'pour', 'hiss', 'stamp', 'crack']
  howls = new Map(
    cues.map((cue) => [
      cue,
      new Howl({
        src: [`/sound/${cue}.webm`, `/sound/${cue}.mp3`],
        loop: LOOPS.has(cue),
        volume: VOLUME[cue],
        preload: true,
      }),
    ]),
  )
  return howls
}

export async function play(cue: Cue): Promise<void> {
  if (!useSound.getState().on) return
  const howl = (await load()).get(cue)
  if (!howl || (LOOPS.has(cue) && howl.playing())) return
  howl.play()
}

function stopAll() {
  howls?.forEach((howl) => howl.stop())
}

export function readSoundPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === '1'
  } catch {
    return false
  }
}
