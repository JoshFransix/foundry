import { type Deployment, deployments } from '@foundry/chain'
import type { Address } from 'viem'
import { http, createConfig, type CreateConnectorFn } from 'wagmi'
import { baseSepolia, foundry } from 'wagmi/chains'
import { injected, mock, walletConnect } from 'wagmi/connectors'

const local = process.env.NEXT_PUBLIC_CHAIN_ID === String(foundry.id)
export const targetChain = local ? foundry : baseSepolia

const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || undefined
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
const castsOverride = process.env.NEXT_PUBLIC_CASTS_ADDRESS as Address | undefined

export const hasWalletConnect = Boolean(projectId)

// Anvil's first default account. Only reachable with ?wallet=mock on a local chain in development.
const ANVIL_ACCOUNT = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'

function connectors(): CreateConnectorFn[] {
  const list: CreateConnectorFn[] = [injected()]
  if (projectId) {
    list.push(
      walletConnect({
        projectId,
        showQrModal: true,
        metadata: {
          name: 'Foundry',
          description: 'Bronze casts minted on Base Sepolia.',
          url: typeof location === 'undefined' ? 'https://localhost' : location.origin,
          icons: [],
        },
      }),
    )
  }
  if (process.env.NODE_ENV !== 'production' && local) {
    list.push(mock({ accounts: [ANVIL_ACCOUNT] }))
  }
  return list
}

export const wagmiConfig = createConfig({
  chains: [targetChain],
  connectors: connectors(),
  transports: { [targetChain.id]: http(rpcUrl) } as Record<number, ReturnType<typeof http>>,
  ssr: true,
})

export function castsDeployment(): Deployment | undefined {
  if (castsOverride) return { address: castsOverride, startBlock: 0n }
  return deployments[targetChain.id]
}

export function explorerTx(hash: string): string | undefined {
  const base = targetChain.blockExplorers?.default.url
  return base ? `${base}/tx/${hash}` : undefined
}

declare module 'wagmi' {
  interface Register {
    config: typeof wagmiConfig
  }
}
