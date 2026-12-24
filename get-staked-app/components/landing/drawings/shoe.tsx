import { Drawing, type DrawingProps } from "./drawing"

export function ShoeDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 360 300" label="A running shoe" {...props}>
      <rect width="360" height="300" fill="#D8EDFA" />
      <rect width="360" height="95" fill="#C6E4F7" />
      <path d="M28.8 79.8c14 -20 40 -20 52 -4c16 -12 40 -4 44 12c14 0 20 10 18 16H18c0 -14 8 -22 10.8 -24Z" fill="#fff" opacity=".85" />
      <path d="M223.2 114c10 -14 30 -14 40 -2c14 -8 32 0 34 12H212.4c0 -6 6 -10 10.8 -10Z" fill="#fff" opacity=".85" />
      <path d="M0 171L50.4 117.8L86.4 152L144 95L201.6 155.8L252 121.6L309.6 163.4L360 133V300H0Z" fill="#AFD5EE" />
      <path d="M144 95L201.6 155.8L180 152L165.6 136.8L151.2 144.4Z" fill="#C9E4F5" />
      <path d="M0 190C54 163.4 108 182.4 162 171S288 159.6 360 180.5V300H0Z" fill="#8FC2E2" />
      <circle cx="268" cy="84" r="36" fill="#F6B545" />
      <path d="M0 196C80 176 140 200 210 188S320 180 360 192V300H0Z" fill="#2FA394" />
      <path d="M0 226L360 204V300H0Z" fill="#4C5678" />
      <path d="M130 248L200 243V249L130 254ZM240 240L310 235V241L240 246Z" fill="#FFFFFF" />
      <ellipse cx="186" cy="268" rx="132" ry="13" fill="#1B2033" opacity=".45" />
      <path d="M68 144C92 160 124 154 140 122L232 182C266 196 302 196 310 220Q314 236 306 244H70Q58 192 68 144Z" fill="#EE4B55" />
      <path d="M68 144C92 160 124 154 140 122L158 134C142 176 104 190 66 182Z" fill="#BF2F40" />
      <path d="M234 184C266 196 302 196 310 220Q312 230 310 236C280 236 246 220 234 184Z" fill="#FF8087" />
      <path d="M62 236H312Q322 248 310 262H78Q60 262 62 236Z" fill="#FFFFFF" />
      <path d="M66 254H316Q314 262 304 262H78Q68 262 66 254Z" fill="#C9D1E6" />
      <path d="M152 164L176 142M172 178L196 156M192 191L216 169" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96 214C130 220 160 210 190 214S230 222 252 214" fill="none" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </Drawing>
  )
}
