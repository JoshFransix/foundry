'use client'

import { castsAbi, isOpen, type MouldId, moulds, shortAddress } from '@foundry/chain'
import { useEffect, useState } from 'react'
import { useAccount, useConnect, useDisconnect, useReadContracts, useSwitchChain } from 'wagmi'
import type { CastState, FailReason } from '@/cast/machine'
import { useCast } from '@/cast/useCast'
import { castsDeployment, explorerTx, targetChain } from '@/web3/config'
import styles from './cast-panel.module.css'

const CONNECTOR_LABELS: Record<string, string> = {
  injected: 'Browser wallet',
  walletConnect: 'WalletConnect',
  mock: 'Test wallet',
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
    if (process.env.NODE_ENV === 'production') return
    if (!new URLSearchParams(location.search).has('wallet')) return
    const mock = connectors.find((c) => c.id === 'mock')
    if (mock && status === 'disconnected') connect({ connector: mock })
  }, [connect, connectors, status])

  const { data, refetch } = useReadContracts({
    allowFailure: false,
    contracts: [
      { address: contract, abi: castsAbi, functionName: 'activeMoulds' },
      { address: contract, abi: castsAbi, functionName: 'price' },
      ...moulds.map(
        (m) =>
          ({
            address: contract,
            abi: castsAbi,
            functionName: 'hasCast',
            args: [address ?? '0x0000000000000000000000000000000000000000', m.id],
          }) as const,
      ),
    ],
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
          {connectors.map((connector) => (
            <button
              key={connector.uid}
              type="button"
              className={styles.button}
              disabled={connecting}
              onClick={() => connect({ connector })}
            >
              {CONNECTOR_LABELS[connector.type] ?? connector.name}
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

  const [mask, price, ...cast] = data ?? []
  const open = moulds.filter((m) => mask !== undefined && isOpen(mask, m.id))
  const selected = choice ?? open[0]?.id ?? null
  const already = selected !== null && cast[selected] === true

  return (
    <div className={styles.panel}>
      <fieldset className={styles.moulds} disabled={busy}>
        <legend className={styles.legend}>Mould</legend>
        {moulds.map((m) => {
          const available = mask !== undefined && isOpen(mask, m.id)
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
              {available && cast[m.id] && <span className={styles.later}>cast</span>}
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
