import { Drawing, type DrawingProps } from "./drawing"

export function LaptopDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 360 300" {...props}>
      <rect width="360" height="300" fill="#9CCDEB" />
      <rect y="226" width="360" height="74" fill="#D48E1C" />
      <rect y="226" width="360" height="8" fill="#F6B545" />
      <path d="M84 66Q84 56 94 56H266Q276 56 276 66V206H84Z" fill="#1B2033" />
      <rect x="96" y="68" width="168" height="126" fill="#2B3250" />
      <path d="M112 90H160M126 110H214M126 130H186M126 150H226M112 170H148" strokeWidth="8" strokeLinecap="round" stroke="#7AD0C2" />
      <path d="M174 90H204M202 130H232" strokeWidth="8" strokeLinecap="round" stroke="#F6B545" />
      <path d="M58 206H302L316 226Q318 236 306 236H54Q42 236 44 226Z" fill="#C9D1E6" />
      <path d="M150 206H210V212H150Z" fill="#7C88AB" />
    </Drawing>
  )
}
