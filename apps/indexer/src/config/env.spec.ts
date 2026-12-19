import { describe, expect, it } from 'vitest'
import { loadEnv } from './env'

const base = {
  DATABASE_URL: 'postgresql://u:p@db:5432/foundry',
  RPC_URL: 'https://sepolia.base.org',
  CASTS_ADDRESS: '0x0000000000000000000000000000000000000001',
  START_BLOCK: '100',
}

describe('loadEnv', () => {
  it('applies defaults and coerces types', () => {
    const env = loadEnv({ ...base, CORS_ORIGINS: 'https://a.dev, https://b.dev' })
    expect(env).toMatchObject({
      CHAIN_ID: 84532,
      START_BLOCK: 100n,
      CONFIRMATIONS: 5,
      LOG_RANGE: 10n,
      CORS_ORIGINS: ['https://a.dev', 'https://b.dev'],
    })
  })

  it('rejects a checkpoint window that cannot cover the confirmation depth', () => {
    expect(() => loadEnv({ ...base, CONFIRMATIONS: '20', CHECKPOINTS: '16' })).toThrow(
      /CHECKPOINTS/,
    )
  })

  it('names every missing variable', () => {
    expect(() => loadEnv({})).toThrow(/DATABASE_URL[\s\S]*RPC_URL/)
  })
})
