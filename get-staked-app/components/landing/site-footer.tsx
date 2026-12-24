import styles from "./sections.module.css"

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <nav aria-label="Footer" className={styles.footerRow}>
        <a href="#top" className={styles.footerLogo}>
          Get Staked
        </a>
        <a href="#streak">Streaks</a>
        <a href="#habits">Habits</a>
        <a href="#pays">Who pays</a>
        <a href="#faq">Questions</a>
      </nav>
    </footer>
  )
}
