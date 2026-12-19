import { type Address, isAddress } from 'viem'
import { z } from 'zod'

const schema = z
  .object({
    DATABASE_URL: z.url(),
    RPC_URL: z.url(),
    CHAIN_ID: z.coerce.number().int().positive().default(84532),
    CASTS_ADDRESS: z
      .string()
      .refine(isAddress, 'not an address')
      .transform((a) => a as Address),
    START_BLOCK: z.coerce.bigint().nonnegative(),
    CONFIRMATIONS: z.coerce.number().int().min(0).max(512).default(5),
    LOG_RANGE: z.coerce.bigint().positive().default(10n),
    POLL_MS: z.coerce.number().int().min(250).default(2000),
    CHECKPOINTS: z.coerce.number().int().min(8).default(128),
    PORT: z.coerce.number().int().default(3000),
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((s) =>
        s
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean),
      ),
  })
  .refine((env) => env.CHECKPOINTS > env.CONFIRMATIONS, {
    message: 'CHECKPOINTS must be larger than CONFIRMATIONS',
    path: ['CHECKPOINTS'],
  })

export type Env = z.infer<typeof schema>

export const ENV = Symbol('ENV')

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = schema.safeParse(source)
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`)
  }
  return result.data
}
