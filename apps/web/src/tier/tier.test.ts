import { describe, expect, it } from 'vitest'
import { chooseTier, type DeviceSignals, profileFor } from './tier'

const desktop: DeviceSignals = {
  webgl2: true,
  reducedMotion: false,
  coarsePointer: false,
  memoryGb: 8,
  cores: 8,
  maxTextureSize: 16384,
}

describe('chooseTier', () => {
  it('gives capable desktops the full scene', () => {
    expect(chooseTier(desktop)).toBe('full')
    expect(chooseTier({ webgl2: true, reducedMotion: false, coarsePointer: false })).toBe('full')
  })

  it('falls back to the still frame without WebGL 2 or with reduced motion', () => {
    expect(chooseTier({ ...desktop, webgl2: false })).toBe('still')
    expect(chooseTier({ ...desktop, reducedMotion: true })).toBe('still')
    expect(chooseTier({ ...desktop, memoryGb: 2 })).toBe('still')
  })

  it('puts phones and modest machines on lite', () => {
    expect(chooseTier({ ...desktop, coarsePointer: true })).toBe('lite')
    expect(chooseTier({ ...desktop, memoryGb: 4 })).toBe('lite')
    expect(chooseTier({ ...desktop, cores: 4 })).toBe('lite')
    expect(chooseTier({ ...desktop, maxTextureSize: 4096 })).toBe('lite')
  })
})

describe('profileFor', () => {
  it('caps pixel ratio at 1.5 on desktop and 1.25 on touch', () => {
    expect(profileFor('full', false).dpr).toEqual([1, 1.5])
    expect(profileFor('full', true).dpr).toEqual([1, 1.25])
    expect(profileFor('lite', false).dpr[1]).toBeLessThanOrEqual(1.25)
  })

  it('casts shadows only on full, with a smaller map on touch', () => {
    expect(profileFor('full', false).shadowMapSize).toBe(2048)
    expect(profileFor('full', true).shadowMapSize).toBe(1024)
    expect(profileFor('lite', false).shadows).toBe(false)
    expect(profileFor('lite', false).shimmer).toBe(false)
    expect(profileFor('full', false).samples).toBeGreaterThan(0)
  })
})
