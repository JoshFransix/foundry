import type { MouldId } from '@foundry/chain'
import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from 'viem'
import type { Hash } from 'viem'

export type FailReason =
  | 'rejected'
  | 'already-cast'
  | 'mould-closed'
  | 'wrong-payment'
  | 'reverted'
  | 'unknown'

export type CastState =
  | { status: 'idle' }
  | { status: 'signing'; mould: MouldId }
  | { status: 'pending'; mould: MouldId; hash: Hash }
  | { status: 'confirmed'; mould: MouldId; hash: Hash; tokenId: bigint }
  | { status: 'failed'; mould: MouldId; reason: FailReason; hash?: Hash }

export type CastEvent =
  | { type: 'start'; mould: MouldId }
  | { type: 'signed'; hash: Hash }
  | { type: 'confirmed'; tokenId: bigint }
  | { type: 'failed'; reason: FailReason }
  | { type: 'reset' }

export const idle: CastState = { status: 'idle' }

/** Events that make no sense in the current state are ignored rather than thrown. */
export function transition(state: CastState, event: CastEvent): CastState {
  switch (event.type) {
    case 'start':
      return state.status === 'signing' || state.status === 'pending'
        ? state
        : { status: 'signing', mould: event.mould }
    case 'signed':
      return state.status === 'signing'
        ? { status: 'pending', mould: state.mould, hash: event.hash }
        : state
    case 'confirmed':
      return state.status === 'pending'
        ? { status: 'confirmed', mould: state.mould, hash: state.hash, tokenId: event.tokenId }
        : state
    case 'failed':
      if (state.status === 'signing') {
        return { status: 'failed', mould: state.mould, reason: event.reason }
      }
      if (state.status === 'pending') {
        return { status: 'failed', mould: state.mould, reason: event.reason, hash: state.hash }
      }
      return state
    case 'reset':
      return state.status === 'signing' || state.status === 'pending' ? state : idle
  }
}

const REVERTS: Record<string, FailReason> = {
  AlreadyCast: 'already-cast',
  MouldClosed: 'mould-closed',
  UnknownMould: 'mould-closed',
  WrongPayment: 'wrong-payment',
}

export function classifyError(error: unknown): FailReason {
  if (!(error instanceof BaseError)) return 'unknown'
  if (error.walk((e) => e instanceof UserRejectedRequestError)) return 'rejected'
  const revert = error.walk((e) => e instanceof ContractFunctionRevertedError)
  if (revert instanceof ContractFunctionRevertedError) {
    const name = revert.data?.errorName
    return (name && REVERTS[name]) || 'reverted'
  }
  return 'unknown'
}
