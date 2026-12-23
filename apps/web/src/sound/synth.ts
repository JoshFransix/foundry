import type { Cue } from './sound'

export interface Synth {
  play: (cue: Cue, volume: number) => void
  stop: () => void
}

type Voice = (ctx: AudioContext, out: AudioNode, at: number) => (() => void) | void

export function createSynth(): Synth {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -10
  limiter.ratio.value = 8
  master.connect(limiter).connect(ctx.destination)

  const noise = noiseBuffer(ctx)
  let furnace: (() => void) | null = null

  const onVisibility = () => {
    if (document.hidden) void ctx.suspend()
    else void ctx.resume()
  }
  document.addEventListener('visibilitychange', onVisibility)

  const voices: Record<Cue, Voice> = {
    furnace: (c, out, at) => roar(c, out, at, noise),
    pour: (c, out, at) => pour(c, out, at, noise),
    hiss: (c, out, at) => hiss(c, out, at, noise),
    stamp: (c, out, at) => stamp(c, out, at, noise),
    crack: (c, out, at) => crack(c, out, at, noise),
  }

  return {
    play(cue, volume) {
      void ctx.resume()
      if (cue === 'furnace' && furnace) return
      const level = ctx.createGain()
      level.gain.value = volume
      level.connect(master)
      const release = voices[cue](ctx, level, ctx.currentTime + 0.02)
      if (cue === 'furnace' && release) furnace = release
    },
    stop() {
      furnace?.()
      furnace = null
    },
  }
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let seed = 0x9e3779b9
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0
    data[i] = seed / 0x80000000 - 1
  }
  return buffer
}

function source(ctx: AudioContext, buffer: AudioBuffer, at: number): AudioBufferSourceNode {
  const node = ctx.createBufferSource()
  node.buffer = buffer
  node.loop = true
  node.loopStart = Math.random() * 1.5
  node.start(at, node.loopStart)
  return node
}

function filter(ctx: AudioContext, type: BiquadFilterType, frequency: number, q = 0.7) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = q
  return node
}

function envelope(ctx: AudioContext, at: number, points: [number, number][]): GainNode {
  const node = ctx.createGain()
  node.gain.setValueAtTime(0.0001, at)
  for (const [time, value] of points) {
    node.gain.exponentialRampToValueAtTime(Math.max(value, 0.0001), at + time)
  }
  return node
}

function roar(ctx: AudioContext, out: AudioNode, at: number, noise: AudioBuffer) {
  const body = source(ctx, noise, at)
  const low = filter(ctx, 'lowpass', 220)
  const throat = filter(ctx, 'bandpass', 420, 1.4)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(1, at + 1.8)

  // Two slow, unrelated wobbles keep the flame from sounding like a fan.
  const flicker = ctx.createGain()
  flicker.gain.value = 0.8
  const lfoA = ctx.createOscillator()
  const lfoB = ctx.createOscillator()
  const depth = ctx.createGain()
  lfoA.frequency.value = 0.31
  lfoB.frequency.value = 1.7
  depth.gain.value = 0.18
  lfoA.connect(depth)
  lfoB.connect(depth)
  depth.connect(flicker.gain)

  const rumble = ctx.createOscillator()
  const rumbleGain = ctx.createGain()
  rumble.frequency.value = 46
  rumbleGain.gain.value = 0.25

  body.connect(low).connect(flicker)
  body.connect(throat).connect(flicker)
  rumble.connect(rumbleGain).connect(flicker)
  flicker.connect(gain).connect(out)
  for (const osc of [lfoA, lfoB, rumble]) osc.start(at)

  return () => {
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0, now + 0.6)
    for (const node of [body, lfoA, lfoB, rumble]) node.stop(now + 0.7)
  }
}

function pour(ctx: AudioContext, out: AudioNode, at: number, noise: AudioBuffer) {
  const length = 3.6
  const stream = source(ctx, noise, at)
  const band = filter(ctx, 'bandpass', 900, 0.9)
  const glug = ctx.createOscillator()
  const glugDepth = ctx.createGain()
  glug.frequency.value = 6.5
  glugDepth.gain.value = 380
  glug.connect(glugDepth).connect(band.frequency)

  const sizzle = filter(ctx, 'highpass', 4200)
  const sizzleGain = ctx.createGain()
  sizzleGain.gain.value = 0.25

  const env = envelope(ctx, at, [
    [0.18, 0.9],
    [length - 0.9, 0.7],
    [length, 0.0001],
  ])
  stream.connect(band).connect(env)
  stream.connect(sizzle).connect(sizzleGain).connect(env)
  env.connect(out)
  glug.start(at)
  stream.stop(at + length)
  glug.stop(at + length)
}

function hiss(ctx: AudioContext, out: AudioNode, at: number, noise: AudioBuffer) {
  const length = 3.2
  const steam = source(ctx, noise, at)
  const high = filter(ctx, 'highpass', 2600)
  const air = filter(ctx, 'bandpass', 6200, 0.5)
  const env = envelope(ctx, at, [
    [0.06, 1],
    [0.6, 0.6],
    [length, 0.0001],
  ])
  steam.connect(high).connect(air).connect(env).connect(out)
  steam.stop(at + length)
}

function stamp(ctx: AudioContext, out: AudioNode, at: number, noise: AudioBuffer) {
  const thud = ctx.createOscillator()
  thud.type = 'sine'
  thud.frequency.setValueAtTime(170, at)
  thud.frequency.exponentialRampToValueAtTime(48, at + 0.28)
  const thudEnv = envelope(ctx, at, [
    [0.005, 1],
    [0.45, 0.0001],
  ])
  thud.connect(thudEnv).connect(out)
  thud.start(at)
  thud.stop(at + 0.5)

  const hit = source(ctx, noise, at)
  const hitBand = filter(ctx, 'bandpass', 2400, 6)
  const hitEnv = envelope(ctx, at, [
    [0.002, 1.4],
    [0.08, 0.0001],
  ])
  hit.connect(hitBand).connect(hitEnv).connect(out)
  hit.stop(at + 0.1)

  // Inharmonic partials read as struck iron rather than a tone.
  for (const [frequency, level] of [
    [523, 0.18],
    [1307, 0.1],
    [2011, 0.06],
  ] as const) {
    const ring = ctx.createOscillator()
    ring.frequency.value = frequency
    const ringEnv = envelope(ctx, at, [
      [0.003, level],
      [0.7, 0.0001],
    ])
    ring.connect(ringEnv).connect(out)
    ring.start(at)
    ring.stop(at + 0.75)
  }
}

function crack(ctx: AudioContext, out: AudioNode, at: number, noise: AudioBuffer) {
  const snaps = [0, 0.045, 0.11, 0.16, 0.27, 0.34, 0.52]
  snaps.forEach((offset, i) => {
    const t = at + offset
    const burst = source(ctx, noise, t)
    const band = filter(ctx, 'bandpass', 1800 + i * 420, 3)
    const peak = (i === 0 ? 1 : 0.55 - i * 0.06) * 3.5
    const env = envelope(ctx, t, [
      [0.002, peak],
      [0.035 + i * 0.004, 0.0001],
    ])
    burst.connect(band).connect(env).connect(out)
    burst.stop(t + 0.06)
  })

  const groan = ctx.createOscillator()
  groan.type = 'triangle'
  groan.frequency.setValueAtTime(180, at)
  groan.frequency.exponentialRampToValueAtTime(70, at + 0.5)
  const groanEnv = envelope(ctx, at, [
    [0.01, 0.45],
    [0.55, 0.0001],
  ])
  groan.connect(groanEnv).connect(out)
  groan.start(at)
  groan.stop(at + 0.6)
}
