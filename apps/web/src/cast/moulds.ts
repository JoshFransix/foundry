import type { MouldKey } from '@foundry/chain'

/** Moulds with a 3D piece. The others stay closed in the panel even if the contract opens them. */
export const BUILT: ReadonlySet<MouldKey> = new Set(['coin', 'key'])
