# Foundry

An NFT mint staged as bronze casting. You pick a mould, the crucible pours while the transaction is pending, the press stamps your token number and address once it confirms, and the piece joins the shelf of recent casts. A failed transaction cracks the cast.

Live at [foundry.joshfransix.work](https://foundry.joshfransix.work), on Base Sepolia.

## Layout

| Path                 | What it is                                                                                                                             |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/contracts` | `Casts`, an ERC-721 with `mint(mouldId)` and fully on-chain SVG metadata. Foundry (forge) project.                                     |
| `packages/chain`     | ABI, addresses and shared types used by the web app and the indexer.                                                                   |
| `apps/indexer`       | NestJS + viem + Prisma. Follows `Cast` events with reorg handling, serves `/casts`, `/casts/:id` and an SSE stream at `/casts/stream`. |
| `apps/web`           | Next.js App Router, React Three Fiber, Theatre.js, wagmi. The scene, the mint flow and the shelf.                                      |

Deployed contract: [`0xc5620164a35d79E9B95B6300D6F600ed00d48383`](https://sepolia.basescan.org/address/0xc5620164a35d79E9B95B6300D6F600ed00d48383) (verified), start block 75156481.

## Running it

Needs Node 22+, pnpm 12 and, for the contracts, [Foundry](https://getfoundry.sh).

```sh
pnpm install
pnpm --filter @foundry/chain build   # the web app and indexer import its dist
```

### Web

```sh
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @foundry/web dev       # http://localhost:3001
```

`NEXT_PUBLIC_RPC_URL` and `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` are enough to mint. Without `NEXT_PUBLIC_INDEXER_URL` the shelf stays empty and cast pages skip the mint transaction link.

`pnpm --filter @foundry/web... run build` builds the chain package first and then the app. The build ends with `scripts/check-bundle.mjs`, which fails if Theatre Studio code reaches the production bundle.

Useful query params:

- `?tier=full|lite|still` forces a quality tier and keeps the frame rate monitor from changing it.
- `?wallet=mock` uses a test connector, only when `NEXT_PUBLIC_CHAIN_ID=31337`.
- `?studio` opens Theatre Studio, dev server only.

### Local chain

```sh
anvil
cd packages/contracts
CASTS_OWNER=0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 \
  forge script script/Deploy.s.sol --rpc-url http://127.0.0.1:8545 --broadcast --unlocked \
  --sender 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

Then run the web app with `NEXT_PUBLIC_CHAIN_ID=31337`, `NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545` and the printed `NEXT_PUBLIC_CASTS_ADDRESS`, and open `/?wallet=mock`.

### Indexer

Needs Postgres. `apps/indexer/docker-compose.yml` runs Postgres and the indexer together; for a host install:

```sh
cp apps/indexer/.env.example apps/indexer/.env
pnpm --filter @foundry/indexer db:migrate
pnpm --filter @foundry/indexer start:dev
```

`POLL_MS` and `LOG_RANGE` set how hard it leans on the RPC. The defaults suit a free Alchemy plan.

### Contracts

```sh
cd packages/contracts
forge test
forge script script/Deploy.s.sol --rpc-url base_sepolia --account <keystore> --broadcast --verify
```

The deploy script refuses any chain other than Base Sepolia and anvil. `ACTIVE_MOULDS` is a bitmask (ring 1, coin 2, key 4, bust 8); `2` opens the coin only. To change it on a live contract:

```sh
cast send <casts address> "setActiveMoulds(uint8)" 6 --account <keystore> --rpc-url base_sepolia
```

### Checks

```sh
pnpm typecheck && pnpm lint && pnpm test
```

## Authoring the camera and the cast sequences

All motion lives in Theatre sheets: `Walk` (the scroll camera) and `Pour`, `Cool`, `Stamp`, `Shelve` and `Crack` (the mint). Their keyframes are in `apps/web/src/theatre/foundry.json`.

1. Run the dev server and open `http://localhost:3001/?studio`.
2. Pick a sheet in the outline, scrub, and edit keyframes. Scrolling drives `Walk`; a cast in progress drives the others.
3. When it looks right, use Studio's export for the `Foundry` project and replace `foundry.json` with the file it saves.
4. `pnpm --filter @foundry/web test` covers the shot boundaries other code relies on (the end of `Walk`, the pour hold point, the stamp hit). Update those tests if you move them deliberately.

Studio is imported only behind `?studio` in development and never ships.

The `Shelve` sheet animates the piece to a fixed spot. At runtime the director offsets it, and the camera with it, toward the slot the new token owns, so editing `Shelve` changes the flight but not where it lands.

## Quality tiers

The tier is chosen once from device signals (`src/tier/tier.ts`):

- **Full:** shadows, MSAA, heat shimmer, 260 sparks. Drops to Lite if the frame rate stays under 50.
- **Lite:** touch devices and modest hardware. No shadows or shimmer, fewer sparks, lower pixel ratio.
- **Still:** reduced motion, no WebGL2, or very low memory. No canvas; one pre-rendered frame per chapter from `public/stills`. They show the shelf as it was when rendered: with a production build running and pointed at the indexer, `pnpm --filter @foundry/web stills [url]` renders them again.

Measured on the shipped build: about 280 KB of gzipped JS on the first load of `/`. The physics engine loads only while a coin is moving. A frame peaks around 330 draw calls and 18k triangles on Full; a full shelf adds about 100 draws.

## Sound

Off until the toggle in the header. Every cue is synthesised with Web Audio (`src/sound/synth.ts`). To use a recording instead, put `<cue>.webm` and `<cue>.mp3` in `public/sound` and add the cue name to `RECORDED` in `src/sound/sound.ts`.

## Not done yet

- Ring and bust moulds: the contract draws them, but only the coin and key have a 3D piece (`src/scene/pieces.ts`). The panel keeps a mould closed until it is in `BUILT` (`src/cast/moulds.ts`), even if the contract opens it.
- Scene geometry is built in code. `scripts/build-assets.mjs` is ready to take Blender exports (meshopt + KTX2) under the same names.

## License

MIT, see [LICENSE](LICENSE).
