import type { Address } from 'viem'

export function shortAddress(address: Address): string {
  const lower = address.toLowerCase()
  return `${lower.slice(0, 6)}...${lower.slice(-4)}`
}

export function stampText(tokenId: bigint | number): string {
  return `#${tokenId}`
}
