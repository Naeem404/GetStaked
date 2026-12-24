import shared from "./landing.module.css"
import styles from "./sections.module.css"

const RECEIPT = [
  { label: "You pay to join", value: "0 SOL" },
  { label: "You lose if you miss a day", value: "0 SOL" },
  { label: "Your reward for finishing", value: "Fixed", reward: true },
  { label: "Paid by", value: "The sponsor" },
]

export function PaysSection() {
  return (
    <section id="pays" className={`${shared.section} ${styles.pays}`}>
      <div className={`${shared.inner} ${shared.split}`}>
        <div className={styles.paysText}>
          <h2 className={`${shared.title} ${styles.paysTitle}`}>
            Who pays?
            <br />
            Not you.
          </h2>
          <p className={`${shared.lead} ${styles.paysLead}`}>
            A sponsor sets the reward aside before the pool starts. Meet the goal and you get a fixed amount in SOL.
          </p>
        </div>
        <div className={styles.receiptSide}>
          <div className={styles.receiptShadow}>
            <div className={styles.receipt}>
              <div className={styles.receiptName}>Get Staked</div>
              <div className={styles.receiptPool}>Morning Run Club, 14 days</div>
              <dl className={styles.receiptLines}>
                {RECEIPT.map(({ label, value, reward }) => (
                  <div key={label} className={styles.receiptLine}>
                    <dt>{label}</dt>
                    <dd className={reward ? styles.receiptReward : undefined}>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className={styles.receiptNote}>Every payout is recorded on Solana, so anyone can check it.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
