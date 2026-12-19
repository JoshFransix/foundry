import { Module } from '@nestjs/common'
import { CHAIN_READER } from './types'
import { ViemChainReader } from './viem-chain-reader'

@Module({
  providers: [{ provide: CHAIN_READER, useClass: ViemChainReader }],
  exports: [CHAIN_READER],
})
export class ChainModule {}
