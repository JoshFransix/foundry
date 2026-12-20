import { SoundToggle } from './SoundToggle'
import { ThemeToggle } from './ThemeToggle'
import styles from './header.module.css'

export function Header() {
  return (
    <header className={styles.header}>
      <a href="#top" className={styles.wordmark}>
        Foundry
      </a>
      <div className={styles.actions}>
        <span className={styles.network}>Base Sepolia</span>
        <SoundToggle />
        <ThemeToggle />
      </div>
    </header>
  )
}
