import type { Address } from 'viem'

export interface Deployment {
  address: Address
  startBlock: bigint
}

export const deployments: Partial<Record<number, Deployment>> = {
  84532: {
    address: '0xc5620164a35d79E9B95B6300D6F600ed00d48383',
    startBlock: 75_156_481n,
  },
}

export function deploymentFor(chainId: number): Deployment {
  const deployment = deployments[chainId]
  if (!deployment) throw new Error(`Casts is not deployed on chain ${chainId}`)
  return deployment
}
