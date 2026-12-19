import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { ENV, type Env } from './config/env'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const env = app.get<Env>(ENV)

  app.enableCors({ origin: env.CORS_ORIGINS, methods: ['GET'] })
  app.enableShutdownHooks()
  await app.listen(env.PORT, '0.0.0.0')
}

void bootstrap()
