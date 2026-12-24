'use client'

import { castsAbi, type MouldId } from '@foundry/chain'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { parseEventLogs } from 'viem'
import { useConfig } from 'wagmi'
import { getAccount, getPublicClient, simulateContract, writeContract } from 'wagmi/actions'
import { castsDeployment } from '@/web3/config'
import { classifyError } from './machine'
import { useCastStore } from './store'

export function useCast() {
  const config = useConfig()
  const queryClient = useQueryClient()
  const state = useCastStore((s) => s.state)
  const dispatch = useCastStore((s) => s.dispatch)

  const start = useCallback(
    async (mould: MouldId, price: bigint) => {
      const deployment = castsDeployment()
      const current = useCastStore.getState().state.status
      if (!deployment || current === 'signing' || current === 'pending') return

      useCastStore.getState().setCaster(getAccount(config).address ?? null)
      dispatch({ type: 'start', mould })
      try {
        const { request } = await simulateContract(config, {
          address: deployment.address,
          abi: castsAbi,
          functionName: 'mint',
          args: [mould],
          value: price,
        })
        const hash = await writeContract(config, request)
        dispatch({ type: 'signed', hash })

        // wagmi's receipt action throws a bare Error on revert; viem's returns the receipt.
        const receipt = await getPublicClient(config).waitForTransactionReceipt({ hash })
        if (receipt.status !== 'success') {
          dispatch({ type: 'failed', reason: 'reverted' })
          return
        }
        const [cast] = parseEventLogs({ abi: castsAbi, eventName: 'Cast', logs: receipt.logs })
        if (!cast) {
          dispatch({ type: 'failed', reason: 'unknown' })
          return
        }
        dispatch({ type: 'confirmed', tokenId: cast.args.tokenId })
      } catch (error) {
        dispatch({ type: 'failed', reason: classifyError(error) })
      } finally {
        await queryClient.invalidateQueries()
      }
    },
    [config, dispatch, queryClient],
  )

  const reset = useCallback(() => dispatch({ type: 'reset' }), [dispatch])

  return { state, start, reset }
}
