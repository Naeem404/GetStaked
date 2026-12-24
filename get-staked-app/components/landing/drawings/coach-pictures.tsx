import { Drawing, type DrawingProps } from "./drawing"

export function WhistleDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 200 160" fit="xMidYMid meet" {...props}>
      <path d="M150 20Q190 30 176 66" fill="none" stroke="#EE4B55" strokeWidth="9" strokeLinecap="round" />
      <path d="M96 56H176V88H140A46 46 0 1 1 96 56Z" fill="#F6B545" />
      <path d="M140 88A46 46 0 0 1 56 128A46 46 0 0 0 128 72H176V88Z" fill="#D48E1C" />
      <circle cx="96" cy="102" r="20" fill="#1B2033" />
      <circle cx="101" cy="108" r="9" fill="#EE4B55" />
      <path d="M112 46H134V64H112Z" fill="#1B2033" />
      <path d="M34 40L18 26M52 28L46 8M26 62L6 60" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
    </Drawing>
  )
}

export function MegaphoneDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 200 160" fit="xMidYMid meet" {...props}>
      <path d="M50 74L140 24V132L50 100Z" fill="#EE4B55" />
      <path d="M50 90L140 92V132L50 100Z" fill="#BF2F40" />
      <ellipse cx="140" cy="78" rx="16" ry="54" fill="#FF8087" />
      <ellipse cx="142" cy="78" rx="8" ry="34" fill="#1B2033" />
      <path d="M50 70Q28 72 28 87T50 104Z" fill="#fff" />
      <path d="M64 104L76 146H98L88 112Z" fill="#fff" />
      <path d="M170 50L190 38M174 78H196M170 106L190 118" stroke="#F6B545" strokeWidth="8" strokeLinecap="round" />
    </Drawing>
  )
}

export function TeacupDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 200 160" fit="xMidYMid meet" {...props}>
      <ellipse cx="96" cy="142" rx="78" ry="10" fill="#1C7369" />
      <path d="M144 76Q184 72 176 100T132 118" fill="none" stroke="#7AD0C2" strokeWidth="11" />
      <path d="M42 66H150V94Q150 138 108 138H84Q42 138 42 94Z" fill="#7AD0C2" />
      <path d="M124 66H150V94Q150 138 108 138H100Q128 124 124 66Z" fill="#2FA394" />
      <ellipse cx="96" cy="66" rx="54" ry="9" fill="#D48E1C" />
      <path d="M76 48C62 34 90 28 76 10M104 48C90 34 118 28 104 10" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" opacity=".85" />
    </Drawing>
  )
}
