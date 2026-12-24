'use client'

import { castsAbi, isOpen, type Mould, type MouldId, moulds, shortAddress } from '@foundry/chain'
import { useEffect, useState } from 'react'
import {
  type Connector,
  useAccount,
  useConnect,
  useDisconnect,
  useReadContracts,
  useSwitchChain,
} from 'wagmi'
import type { CastState, FailReason } from '@/cast/machine'
import { BUILT } from '@/cast/moulds'
import { useCast } from '@/cast/useCast'
import { castsDeployment, explorerTx, targetChain } from '@/web3/config'
import styles from './cast-panel.module.css'

function walletOptions(connectors: readonly Connector[]): Connector[] {
  const announced = connectors.some((c) => c.type === 'injected' && c.id !== 'injected')
  return connectors.filter((c) => !(announced && c.id === 'injected'))
}

function walletLabel(connector: Connector): string {
  if (connector.id === 'injected') return 'Browser wallet'
  if (connector.type === 'mock') return 'Test wallet'
  return connector.name
}

// Wallets often hand over raw SVG, where a colour's # would end the data URI early.
function iconSrc(icon: string): string {
  const raw = icon.trim()
  const head = /^data:image\/svg\+xml(;charset=[\w-]+)?,/i.exec(raw)
  if (!head) return raw
  return `data:image/svg+xml,${encodeURIComponent(decoded(raw.slice(head[0].length)))}`
}

function decoded(text: string): string {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

const FAILURES: Record<FailReason, string> = {
  rejected: 'Signature declined. Nothing was poured.',
  'already-cast': 'This wallet has already cast from that mould.',
  'mould-closed': 'That mould is not open yet.',
  'wrong-payment': 'The price changed while you were signing. Try again.',
  reverted: 'The transaction failed and the cast cracked.',
  unknown: 'Something went wrong. Try again.',
}

function statusText(state: CastState): string {
  switch (state.status) {
    case 'idle':
      return ''
    case 'signing':
      return 'Confirm the cast in your wallet.'
    case 'pending':
      return 'Poured. Cooling while the network confirms.'
    case 'confirmed':
      return `Cast #${state.tokenId} is yours.`
    case 'failed':
      return FAILURES[state.reason]
  }
}

export function CastPanel() {
  const deployment = castsDeployment()
  if (!deployment) {
    return (
      <div className={styles.panel}>
        <p className={styles.muted}>Casting opens once the contract is live on Base Sepolia.</p>
      </div>
    )
  }
  return <Connected address={deployment.address} />
}

function Connected({ address: contract }: { address: `0x${string}` }) {
  const { address, chainId, status } = useAccount()
  const { connect, connectors, isPending: connecting } = useConnect()
  const { disconnect } = useDisconnect()
  const { switchChain, isPending: switching } = useSwitchChain()
  const { state, start } = useCast()
  const [choice, setChoice] = useState<MouldId | null>(null)

  useEffect(() => {
    if (!new URLSearchParams(location.search).has('wallet')) return
    const mock = connectors.find((c) => c.id === 'mock')
    if (mock && status === 'disconnected') connect({ connector: mock })
  }, [connect, connectors, status])

  const { data: settings } = useReadContracts({
    allowFailure: false,
    contracts: [
      { address: contract, abi: castsAbi, functionName: 'activeMoulds' },
      { address: contract, abi: castsAbi, functionName: 'price' },
    ],
  })
  const { data: cast, refetch } = useReadContracts({
    allowFailure: false,
    query: { enabled: Boolean(address) },
    contracts: moulds.map((m) => ({
      address: contract,
      abi: castsAbi,
      functionName: 'hasCast' as const,
      args: [address!, m.id] as const,
    })),
  })

  useEffect(() => {
    if (state.status === 'confirmed' || state.status === 'failed') void refetch()
  }, [state.status, refetch])

  const busy = state.status === 'signing' || state.status === 'pending'
  const message = statusText(state)
  const link = 'hash' in state && state.hash ? explorerTx(state.hash) : undefined

  if (!address) {
    return (
      <div className={styles.panel}>
        <p className={styles.muted}>Connect a wallet to cast.</p>
        <div className={styles.row}>
          {walletOptions(connectors).map((connector) => (
            <button
              key={connector.uid}
              type="button"
              className={styles.button}
              disabled={connecting}
              onClick={() => connect({ connector })}
            >
              {connector.icon && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className={styles.icon}
                  src={iconSrc(connector.icon)}
                  alt=""
                  width={20}
                  height={20}
                  onError={(e) => {
                    e.currentTarget.hidden = true
                  }}
                />
              )}
              {walletLabel(connector)}
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (chainId !== targetChain.id) {
    return (
      <div className={styles.panel}>
        <p className={styles.muted}>Your wallet is on another network.</p>
        <button
          type="button"
          className={styles.button}
          disabled={switching}
          onClick={() => switchChain({ chainId: targetChain.id })}
        >
          Switch to {targetChain.name}
        </button>
      </div>
    )
  }

  const [mask, price] = settings ?? []
  const ready = (m: Mould) => mask !== undefined && isOpen(mask, m.id) && BUILT.has(m.key)
  const open = moulds.filter(ready)
  const selected = choice ?? open[0]?.id ?? null
  const already = selected !== null && cast?.[selected] === true

  return (
    <div className={styles.panel}>
      <fieldset className={styles.moulds} disabled={busy}>
        <legend className={styles.legend}>Mould</legend>
        {moulds.map((m) => {
          const available = ready(m)
          return (
            <label key={m.id} className={styles.mould} data-closed={!available || undefined}>
              <input
                type="radio"
                name="mould"
                value={m.id}
                checked={selected === m.id}
                disabled={!available}
                onChange={() => setChoice(m.id)}
              />
              <span>{m.label}</span>
              {!available && <span className={styles.later}>later</span>}
              {available && cast?.[m.id] && <span className={styles.later}>cast</span>}
            </label>
          )
        })}
      </fieldset>

      <button
        type="button"
        className={styles.cast}
        disabled={busy || selected === null || already || price === undefined}
        onClick={() => selected !== null && price !== undefined && void start(selected, price)}
      >
        {already ? 'Already cast' : busy ? 'Casting' : 'Cast'}
      </button>

      <p className={styles.status} role="status" aria-live="polite">
        {message}
        {link && (
          <>
            {' '}
            <a href={link} target="_blank" rel="noreferrer">
              View transaction
            </a>
          </>
        )}
      </p>

      <p className={styles.account}>
        {shortAddress(address)}
        <button type="button" className={styles.link} onClick={() => disconnect()}>
          Disconnect
        </button>
      </p>
    </div>
  )
}
