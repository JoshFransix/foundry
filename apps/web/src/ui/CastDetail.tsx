'use client'

import { castsAbi, mouldById, shortAddress, stampText } from '@foundry/chain'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import { useMemo } from 'react'
import type { Address, Hash } from 'viem'
import { useReadContracts } from 'wagmi'
import { indexerUrl } from '@/shelf/feed'
import { castsDeployment, explorerTx, targetChain } from '@/web3/config'
import styles from './cast-detail.module.css'

const explorer = targetChain.blockExplorers?.default.url

function imageOf(tokenUri: string | undefined): string | undefined {
  const prefix = 'data:application/json;base64,'
  if (!tokenUri?.startsWith(prefix)) return undefined
  try {
    return (JSON.parse(atob(tokenUri.slice(prefix.length))) as { image?: string }).image
  } catch {
    return undefined
  }
}

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeStyle: 'short' })

export function CastDetail({ id }: { id: string }) {
  const deployment = castsDeployment()
  return (
    <main className={styles.page}>
      <Link href="/" className={styles.back}>
        Back to the foundry
      </Link>
      {deployment ? (
        <Detail tokenId={BigInt(id)} contract={deployment.address} />
      ) : (
        <p className={styles.muted}>The contract is not live on this network yet.</p>
      )}
    </main>
  )
}

function Detail({ tokenId, contract }: { tokenId: bigint; contract: Address }) {
  const { data, isPending } = useReadContracts({
    contracts: [
      { address: contract, abi: castsAbi, functionName: 'record', args: [tokenId] },
      { address: contract, abi: castsAbi, functionName: 'ownerOf', args: [tokenId] },
      { address: contract, abi: castsAbi, functionName: 'tokenURI', args: [tokenId] },
    ],
  })
  const indexed = useQuery({
    queryKey: ['cast', tokenId.toString()],
    enabled: Boolean(indexerUrl),
    retry: false,
    queryFn: async () => {
      const response = await fetch(`${indexerUrl}/casts/${tokenId}`)
      if (!response.ok) return null
      return (await response.json()) as { txHash: Hash }
    },
  })

  const [record, owner, uri] = data ?? []
  const image = useMemo(() => imageOf(uri?.result), [uri?.result])

  if (isPending) return <p className={styles.muted}>Reading the chain...</p>
  if (!record || record.status !== 'success') {
    return (
      <p className={styles.muted}>
        Cast #{tokenId.toString()} has not been poured yet. <Link href="/">Pour one</Link>.
      </p>
    )
  }

  const { caster, mould, castAt } = record.result
  const holder = owner?.status === 'success' ? owner.result : undefined
  const tx = indexed.data?.txHash ? explorerTx(indexed.data.txHash) : undefined

  return (
    <article className={styles.layout}>
      <figure className={styles.art}>
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={`A bronze ${mouldById(mould).label.toLowerCase()} stamped ${stampText(tokenId)} and ${shortAddress(caster)}`}
            width={600}
            height={600}
          />
        )}
      </figure>
      <div className={styles.info}>
        <p className={styles.label}>
          <span>{mouldById(mould).label}</span>
          <span>Base Sepolia</span>
        </p>
        <h1 className={styles.title}>Cast #{tokenId.toString()}</h1>
        <dl className={styles.facts}>
          <div>
            <dt>Cast by</dt>
            <dd>
              <AddressLink value={caster} />
            </dd>
          </div>
          {holder && holder.toLowerCase() !== caster.toLowerCase() && (
            <div>
              <dt>Held by</dt>
              <dd>
                <AddressLink value={holder} />
              </dd>
            </div>
          )}
          <div>
            <dt>Poured</dt>
            <dd>{dateFormat.format(new Date(castAt * 1000))}</dd>
          </div>
        </dl>
        <p className={styles.links}>
          {explorer && (
            <a href={`${explorer}/token/${contract}?a=${tokenId}`} target="_blank" rel="noreferrer">
              Token on Basescan
            </a>
          )}
          {tx && (
            <a href={tx} target="_blank" rel="noreferrer">
              Mint transaction
            </a>
          )}
        </p>
      </div>
    </article>
  )
}

function AddressLink({ value }: { value: Address }) {
  const label = shortAddress(value)
  return explorer ? (
    <a href={`${explorer}/address/${value}`} target="_blank" rel="noreferrer" title={value}>
      {label}
    </a>
  ) : (
    <span title={value}>{label}</span>
  )
}
