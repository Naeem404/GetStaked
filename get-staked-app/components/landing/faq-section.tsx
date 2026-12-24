import shared from "./landing.module.css"
import styles from "./sections.module.css"

const QUESTIONS = [
  {
    question: "Do I need to know anything about crypto?",
    answer:
      "No. You sign in with email and join for free. You only connect a Phantom wallet so there’s somewhere to send your reward.",
  },
  {
    question: "What happens if I miss a day?",
    answer: "That square stays dark and your streak starts again. You don’t lose any money.",
  },
  {
    question: "What if the AI gets my photo wrong?",
    answer: "When it isn’t sure, it doesn’t decide. The photo goes to someone in your pool, or a friend, who makes the call.",
  },
  {
    question: "Who sees my photos?",
    answer: "The AI checks them. If one is unclear, the person asked to review it sees it too.",
  },
  {
    question: "Where does the reward money come from?",
    answer: "A sponsor sets it aside for the pool. It never comes from other players.",
  },
]

export function FaqSection() {
  return (
    <section id="faq" className={`${shared.section} ${styles.faq}`}>
      <div className={`${shared.inner} ${shared.split} ${styles.faqRow}`}>
        <h2 className={`${shared.title} ${styles.faqTitle}`}>
          Fair
          <br />
          questions.
        </h2>
        <div className={styles.questions}>
          {QUESTIONS.map(({ question, answer }, i) => (
            <details key={question} open={i === 0} className={styles.question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
