import type { Address } from 'viem'

export interface Deployment {
  address: Address
  startBlock: bigint
}

// Keyed by chain id. Base Sepolia (84532) goes in once the deploy script has run.
export const deployments: Partial<Record<number, Deployment>> = {}

export function deploymentFor(chainId: number): Deployment {
  const deployment = deployments[chainId]
  if (!deployment) throw new Error(`Casts is not deployed on chain ${chainId}`)
  return deployment
}
