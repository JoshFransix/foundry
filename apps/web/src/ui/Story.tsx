import type { ReactNode } from 'react'
import { CastPanel } from './CastPanel'
import { LatestCasts } from './LatestCasts'
import styles from './story.module.css'

interface ChapterProps {
  index: string
  label: string
  title: ReactNode
  children: ReactNode
  as?: 'h1' | 'h2'
}

function Chapter({ index, label, title, children, as: Heading = 'h2' }: ChapterProps) {
  return (
    <section className={styles.chapter} aria-labelledby={`chapter-${index}`}>
      <div className={styles.column}>
        <p className={styles.label}>
          <span>{index}</span>
          <span>{label}</span>
        </p>
        <Heading id={`chapter-${index}`} className={styles.title}>
          {title}
        </Heading>
        <div className={styles.body}>{children}</div>
      </div>
    </section>
  )
}

export function Story() {
  return (
    <main id="top" className={styles.story}>
      <div className={styles.panel} aria-hidden="true" />
      <Chapter index="01" label="Floor" title="Foundry" as="h1">
        <p>
          Every token here is a small bronze cast. You choose a mould, the crucible pours, and a
          press stamps your token number and address into the metal. Casting is the mint.
        </p>
        <p className={styles.note}>
          Base Sepolia testnet. Free, one piece per mould for each wallet.
        </p>
      </Chapter>

      <Chapter index="02" label="Heat" title="Twelve hundred degrees">
        <p>
          Bronze melts at around 950 °C, so the furnace runs well above that. The metal leaves the
          crucible close to white and starts losing colour the moment it meets the air.
        </p>
      </Chapter>

      <Chapter index="03" label="Moulds" title="Four on the rack">
        <p>
          A ring, a coin, a key and a small bust. The coin is open now. The others open later from
          the same contract, so nothing gets redeployed and no piece changes.
        </p>
      </Chapter>

      <Chapter index="04" label="Pour" title="Cooling while it confirms">
        <p>
          Your wallet signs the mint and the pour starts straight away. The metal cools in the mould
          for as long as the network takes. If the transaction fails, the cast cracks.
        </p>
        <CastPanel />
      </Chapter>

      <Chapter index="05" label="Shelf" title="Stamped and shelved">
        <p>
          Once it confirms, the press stamps the piece and it joins every other cast on the shelf.
          The image is drawn on chain, so the stamp you see here is the one in your wallet.
        </p>
        <LatestCasts />
      </Chapter>
    </main>
  )
}
