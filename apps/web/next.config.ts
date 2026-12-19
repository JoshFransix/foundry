import type { NextConfig } from 'next'

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@foundry/chain'],
  agentRules: false,
  experimental: { agentUpgrade: false },
}

export default config
