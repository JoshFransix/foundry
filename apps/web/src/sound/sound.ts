import type { Howl } from 'howler'
import { create } from 'zustand'
import { createSynth, type Synth } from './synth'

export type Cue = 'furnace' | 'pour' | 'hiss' | 'stamp' | 'crack'

const SOUND_KEY = 'foundry-sound'
const VOLUME: Record<Cue, number> = { furnace: 0.35, pour: 0.7, hiss: 0.5, stamp: 0.8, crack: 0.8 }

// Cues with a file in public/sound/{cue}.webm and .mp3. The rest are synthesised.
const RECORDED: ReadonlySet<Cue> = new Set<Cue>([])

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

const howls = new Map<Cue, Howl>()
let synth: Synth | null = null

// Howler stays out of the first load; it is only fetched for cues that have a recording.
async function recording(cue: Cue): Promise<Howl> {
  const existing = howls.get(cue)
  if (existing) return existing
  const { Howl } = await import('howler')
  const howl = new Howl({
    src: [`/sound/${cue}.webm`, `/sound/${cue}.mp3`],
    loop: cue === 'furnace',
    volume: VOLUME[cue],
  })
  howls.set(cue, howl)
  return howl
}

export async function play(cue: Cue): Promise<void> {
  if (!useSound.getState().on) return
  if (RECORDED.has(cue)) {
    const howl = await recording(cue)
    if (cue !== 'furnace' || !howl.playing()) howl.play()
    return
  }
  // Created synchronously so the context starts inside the click that turned sound on.
  synth ??= createSynth()
  synth.play(cue, VOLUME[cue])
}

function stopAll() {
  howls.forEach((howl) => howl.stop())
  synth?.stop()
}

export function readSoundPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) === '1'
  } catch {
    return false
  }
}
