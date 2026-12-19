# Build from the repo root: docker compose -f apps/indexer/docker-compose.yml up -d --build
FROM node:24-alpine AS build
RUN npm install -g pnpm@12.18.0
WORKDIR /repo

COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/chain/package.json packages/chain/
COPY apps/indexer/package.json apps/indexer/
RUN pnpm install --frozen-lockfile --filter @foundry/indexer...

COPY packages/chain packages/chain
COPY apps/indexer apps/indexer
RUN pnpm --filter @foundry/chain build \
 && pnpm --filter @foundry/indexer build \
 && pnpm --filter @foundry/indexer deploy --prod /out

FROM node:24-alpine
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
