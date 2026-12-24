import { Face, FACE_NAMES } from "./faces"
import styles from "./app.module.css"

const TINTS = ["#ffdcc2", "#bfe1f7", "#f6b545", "#cfebdb"]
const FACE = "face:"

/** Someone's face or picture, or their first letter when they haven't picked one. */
export function Avatar({ name, picture, className }: { name: string; picture: string | null; className?: string }) {
  const box = `${styles.avatar} ${className ?? ""}`
  const face = FACE_NAMES.find((who) => FACE + who === picture)
  if (face) {
    return (
      <span className={box} style={{ background: "#bfe1f7" }}>
        <Face who={face} />
      </span>
    )
  }
  if (picture && !picture.startsWith(FACE)) {
    return (
      <span className={box}>
        {/* A photo from anywhere, so not one Next can resize. */}
        <img src={picture} alt="" />
      </span>
    )
  }
  const letter = [...name.trim()][0]?.toUpperCase() ?? "?"
  return (
    <span className={box} aria-hidden="true" style={{ background: TINTS[letter.charCodeAt(0) % TINTS.length] }}>
      {letter}
    </span>
  )
}
