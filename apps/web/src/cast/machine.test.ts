import { castsAbi } from '@foundry/chain'
import {
  BaseError,
  ContractFunctionExecutionError,
  ContractFunctionRevertedError,
  encodeErrorResult,
  UserRejectedRequestError,
  zeroAddress,
} from 'viem'
import { describe, expect, it } from 'vitest'
import { type CastState, classifyError, idle, transition } from './machine'

const hash = `0x${'ab'.repeat(32)}` as const

function run(...events: Parameters<typeof transition>[1][]): CastState {
  return events.reduce(transition, idle)
}

function revert(errorName: string, args: readonly unknown[]) {
  const data = encodeErrorResult({ abi: castsAbi, errorName, args } as never)
  const cause = new ContractFunctionRevertedError({ abi: castsAbi, data, functionName: 'mint' })
  return new ContractFunctionExecutionError(cause, {
    abi: castsAbi,
    functionName: 'mint',
    args: [1],
    contractAddress: zeroAddress,
  })
}

describe('cast machine', () => {
  it('walks the happy path', () => {
    expect(run({ type: 'start', mould: 1 })).toEqual({ status: 'signing', mould: 1 })
    expect(run({ type: 'start', mould: 1 }, { type: 'signed', hash })).toEqual({
      status: 'pending',
      mould: 1,
      hash,
    })
    expect(
      run(
        { type: 'start', mould: 1 },
        { type: 'signed', hash },
        { type: 'confirmed', tokenId: 7n },
      ),
    ).toEqual({ status: 'confirmed', mould: 1, hash, tokenId: 7n })
  })

  it('keeps the hash when a sent transaction fails', () => {
    expect(
      run(
        { type: 'start', mould: 1 },
        { type: 'signed', hash },
        { type: 'failed', reason: 'reverted' },
      ),
    ).toEqual({ status: 'failed', mould: 1, reason: 'reverted', hash })
  })

  it('ignores events out of order', () => {
    expect(run({ type: 'signed', hash })).toBe(idle)
    expect(run({ type: 'confirmed', tokenId: 1n })).toBe(idle)
    expect(run({ type: 'start', mould: 1 }, { type: 'confirmed', tokenId: 1n })).toEqual({
      status: 'signing',
      mould: 1,
    })
  })

  it('will not start or reset while a cast is in flight', () => {
    const pending = run({ type: 'start', mould: 1 }, { type: 'signed', hash })
    expect(transition(pending, { type: 'start', mould: 0 })).toBe(pending)
    expect(transition(pending, { type: 'reset' })).toBe(pending)
  })

  it('can start again after a failure', () => {
    const failed = run({ type: 'start', mould: 1 }, { type: 'failed', reason: 'rejected' })
    expect(transition(failed, { type: 'start', mould: 1 })).toEqual({ status: 'signing', mould: 1 })
    expect(transition(failed, { type: 'reset' })).toBe(idle)
  })
})

describe('classifyError', () => {
  it('spots a rejected signature', () => {
    const error = new BaseError('wallet said no', {
      cause: new UserRejectedRequestError(new Error()),
    })
    expect(classifyError(error)).toBe('rejected')
  })

  it('maps contract errors by name', () => {
    expect(classifyError(revert('AlreadyCast', [zeroAddress, 1]))).toBe('already-cast')
    expect(classifyError(revert('MouldClosed', [2]))).toBe('mould-closed')
    expect(classifyError(revert('WrongPayment', [0n, 1n]))).toBe('wrong-payment')
  })

  it('falls back for anything else', () => {
    expect(classifyError(new Error('boom'))).toBe('unknown')
    expect(classifyError('boom')).toBe('unknown')
  })
})
