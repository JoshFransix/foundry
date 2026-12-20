export type Tier = 'full' | 'lite' | 'still'

export interface DeviceSignals {
  webgl2: boolean
  reducedMotion: boolean
  coarsePointer: boolean
  memoryGb?: number
  cores?: number
  maxTextureSize?: number
}

export interface TierProfile {
  dpr: [number, number]
  shadows: boolean
  shadowMapSize: number
  /** MSAA samples on the scene buffer the post pass reads. */
  samples: number
  shimmer: boolean
  sparks: number
}

export function chooseTier(s: DeviceSignals): Tier {
  if (!s.webgl2 || s.reducedMotion) return 'still'
  if (s.memoryGb !== undefined && s.memoryGb <= 2) return 'still'
  if (s.coarsePointer) return 'lite'
  if (s.memoryGb !== undefined && s.memoryGb <= 4) return 'lite'
  if (s.cores !== undefined && s.cores <= 4) return 'lite'
  if (s.maxTextureSize !== undefined && s.maxTextureSize < 8192) return 'lite'
  return 'full'
}

export function profileFor(tier: Tier, coarsePointer: boolean): TierProfile {
  const maxDpr = coarsePointer ? 1.25 : 1.5
  if (tier === 'full') {
    return {
      dpr: [1, maxDpr],
      shadows: true,
      shadowMapSize: coarsePointer ? 1024 : 2048,
      samples: 4,
      shimmer: true,
      sparks: 260,
    }
  }
  return {
    dpr: [1, Math.min(maxDpr, 1.25)],
    shadows: false,
    shadowMapSize: 0,
    samples: 0,
    shimmer: false,
    sparks: 110,
  }
}

export function readSignals(): DeviceSignals {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2')
  const nav = navigator as Navigator & { deviceMemory?: number }
  const signals: DeviceSignals = {
    webgl2: gl !== null,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    coarsePointer: matchMedia('(pointer: coarse)').matches,
    memoryGb: nav.deviceMemory,
    cores: nav.hardwareConcurrency || undefined,
    maxTextureSize: gl?.getParameter(gl.MAX_TEXTURE_SIZE) as number | undefined,
  }
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return signals
}
