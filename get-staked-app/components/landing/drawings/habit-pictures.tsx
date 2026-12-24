import { useId } from "react"

import { Drawing, type DrawingProps } from "./drawing"

export function BenchDrawing(props: DrawingProps) {
  const clip = useId()
  const clip1 = useId()
  return (
    <Drawing viewBox="0 0 360 300" {...props}>
      <rect width="360" height="300" fill="#2B3250" />
      <clipPath id={clip}>
        <rect x="34" y="0" width="292" height="176" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <g transform="translate(14 0)">
          <rect width="360" height="196" fill="#D8EDFA" />
          <rect width="360" height="80.96" fill="#C6E4F7" />
          <path d="M28.8 68.01c14 -20 40 -20 52 -4c16 -12 40 -4 44 12c14 0 20 10 18 16H18c0 -14 8 -22 10.8 -24Z" fill="#fff" opacity=".85" />
          <path d="M223.2 97.152c10 -14 30 -14 40 -2c14 -8 32 0 34 12H212.4c0 -6 6 -10 10.8 -10Z" fill="#fff" opacity=".85" />
          <path d="M0 145.728L50.4 100.39L86.4 129.54L144 80.96L201.6 132.77L252 103.63L309.6 139.25L360 113.34V196H0Z" fill="#AFD5EE" />
          <path d="M144 80.96L201.6 132.77L180 129.54L165.6 116.58L151.2 123.06Z" fill="#C9E4F5" />
          <path d="M0 161.92C54 139.25 108 155.44 162 145.728S288 136.01 360 153.824V196H0Z" fill="#8FC2E2" />
        </g>
      </g>
      <path d="M131 0V176M229 0V176" fill="none" stroke="#4C5678" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="0" y="172" width="360" height="10" fill="#4C5678" />
      <rect y="226" width="360" height="74" fill="#1B2033" />
      <ellipse cx="302.8" cy="233.32" rx="37.4" ry="6.8" fill="#1B2033" opacity=".28" />
      <clipPath id={clip1}>
        <circle cx="296" cy="200" r="34" />
      </clipPath>
      <g clipPath={`url(#${clip1})`}>
        <circle cx="296" cy="200" r="34" fill="#1C7369" />
        <circle cx="288.52" cy="193.2" r="34" fill="#2FA394" />
        <path d="M262 196.6Q296 211.9 330 196.6M262 210.2Q296 225.5 330 210.2" fill="none" stroke="#1C7369" strokeWidth="2.38" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M274.92 189.8Q280.7 178.92 291.92 176.88" fill="none" stroke="#7AD0C2" strokeWidth="4.42" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="150" cy="256" rx="104" ry="14" fill="#0B0E1A" opacity=".6" />
      <path d="M104 142C82 56 206 56 184 142" fill="none" stroke="#C9D1E6" strokeWidth="21" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M100 126C88 68 150 56 174 84" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M144 112C214 112 232 172 218 218Q210 254 184 256H104Q78 254 70 218C56 172 74 112 144 112Z" fill="#EE4B55" />
      <path d="M168 116C216 128 230 176 218 218Q210 254 184 256H160C204 226 206 154 168 116Z" fill="#BF2F40" />
      <path d="M86 178C86 152 98 138 114 132" fill="none" stroke="#FF8087" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="translate(262 250) scale(1.25) rotate(-4)">
        <rect x="-20" y="-4" width="40" height="8" fill="#C9D1E6" />
        <rect x="-20" y="-4" width="40" height="3" fill="#fff" />
        <g transform="scale(-1 1)">
          <rect x="16" y="-16" width="13" height="32" rx="4" fill="#4C5678" />
          <rect x="29" y="-12" width="8" height="24" rx="3" fill="#4C5678" />
          <rect x="16" y="-16" width="13" height="10" rx="4" fill="#7C88AB" />
        </g>
        <g transform="scale(1 1)">
          <rect x="16" y="-16" width="13" height="32" rx="4" fill="#4C5678" />
          <rect x="29" y="-12" width="8" height="24" rx="3" fill="#4C5678" />
          <rect x="16" y="-16" width="13" height="10" rx="4" fill="#7C88AB" />
        </g>
      </g>
    </Drawing>
  )
}

export function WaterDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 360 300" {...props}>
      <rect width="360" height="300" fill="#78B4DB" />
      <circle cx="180" cy="150" r="118" fill="#9CCDEB" />
      <rect y="238" width="360" height="62" fill="#2B3250" />
      <rect y="238" width="360" height="7" fill="#4C5678" />
      <ellipse cx="190" cy="262" rx="130" ry="11" fill="#1B2033" opacity=".5" />
      <path d="M208 40H272V62H208Z" fill="#2B3250" />
      <path d="M212 62H268V78Q292 88 292 112V240Q292 260 272 260H208Q188 260 188 240V112Q188 88 212 78Z" fill="#2FA394" />
      <path d="M252 62H268V78Q292 88 292 112V240Q292 260 272 260H252Z" fill="#1C7369" />
      <rect x="188" y="136" width="104" height="58" fill="#FFFFFF" />
      <path d="M240 146C254 162 258 170 258 176A18 14 0 0 1 222 176C222 170 226 162 240 146Z" fill="#78B4DB" />
      <path d="M202 118V240" fill="none" stroke="#7AD0C2" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M70 118H178L166 262H82Z" fill="#E6F5FD" />
      <path d="M74 158Q98 148 124 158T174 158L166 262H82Z" fill="#64B7E2" />
      <path d="M148 158Q162 162 174 158L166 262H142Z" fill="#4299C9" />
      <path d="M86 132L94 246" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="172" cy="112" r="25" fill="#F6B545" />
      <circle cx="172" cy="112" r="19" fill="#FFE09A" />
      <path d="M172 94V130M156 103L188 121M156 121L188 103" fill="none" stroke="#F6B545" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </Drawing>
  )
}

export function SketchDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 360 300" {...props}>
      <rect width="360" height="300" fill="#F6B545" />
      <g transform="rotate(-6 170 160)">
        <rect x="54" y="42" width="232" height="226" fill="#D48E1C" />
        <rect x="44" y="32" width="232" height="226" fill="#FFFFFF" />
        <rect x="44" y="32" width="232" height="20" fill="#2B3250" />
        <path d="M60 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M86 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M112 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M138 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M164 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M190 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M216 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M242 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M260 24V44" fill="none" stroke="#C9D1E6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M66 210L112 126L142 176L176 106L252 210Z" fill="#9CCDEB" />
        <path d="M176 106L252 210H206L190 160L176 172Z" fill="#78B4DB" />
        <path d="M176 106L160 139L174 134L182 146L194 131Z" fill="#FFFFFF" />
        <circle cx="228" cy="92" r="17" fill="#EE4B55" />
        <path d="M62 212Q110 204 158 214T258 210" fill="none" stroke="#2B3250" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M66 236H128" fill="none" stroke="#7C88AB" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform="translate(262 206) rotate(38)">
        <path d="M-15 -150H15V0H-15Z" fill="#EE4B55" />
        <path d="M4 -150H15V0H4Z" fill="#BF2F40" />
        <path d="M-15 0H15L0 40Z" fill="#F7D9AE" />
        <path d="M-6 24H6L0 40Z" fill="#1B2033" />
      </g>
    </Drawing>
  )
}

export function ShowerDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 360 300" {...props}>
      <rect width="360" height="300" fill="#DDF0FA" />
      <path d="M0 60H360M0 120H360M0 180H360M0 240H360M60 0V300M120 0V300M180 0V300M240 0V300M300 0V300" fill="none" stroke="#C3E1F2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect y="262" width="360" height="38" fill="#2FA394" />
      <path d="M360 34H236Q180 34 180 76" fill="none" stroke="#4C5678" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M356 29H236Q176 30 174 72" fill="none" stroke="#7C88AB" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M100 128C100 60 260 60 260 128Z" fill="#2B3250" />
      <path d="M208 82C240 90 260 104 260 128H222C222 108 218 94 208 82Z" fill="#1B2033" />
      <path d="M118 116C122 98 136 88 152 84" fill="none" stroke="#7C88AB" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="90" y="126" width="180" height="15" rx="7" fill="#4C5678" />
      <path d="M112 160C123 177 121 190 112 190C103 190 101 177 112 160Z" fill="#4299C9" />
      <path d="M146 152C157 169 155 182 146 182C137 182 135 169 146 152Z" fill="#78B4DB" />
      <path d="M180 162C191 179 189 192 180 192C171 192 169 179 180 162Z" fill="#78B4DB" />
      <path d="M214 152C225 169 223 182 214 182C205 182 203 169 214 152Z" fill="#4299C9" />
      <path d="M248 160C259 177 257 190 248 190C239 190 237 177 248 160Z" fill="#78B4DB" />
      <path d="M128 198C139 215 137 228 128 228C119 228 117 215 128 198Z" fill="#78B4DB" />
      <path d="M164 204C175 221 173 234 164 234C155 234 153 221 164 204Z" fill="#4299C9" />
      <path d="M198 196C209 213 207 226 198 226C189 226 187 213 198 196Z" fill="#78B4DB" />
      <path d="M232 204C243 221 241 234 232 234C223 234 221 221 232 204Z" fill="#78B4DB" />
      <path d="M108 236C119 253 117 266 108 266C99 266 97 253 108 236Z" fill="#4299C9" />
      <path d="M146 240C157 257 155 270 146 270C137 270 135 257 146 240Z" fill="#78B4DB" />
      <path d="M182 236C193 253 191 266 182 266C173 266 171 253 182 236Z" fill="#78B4DB" />
      <path d="M216 242C227 259 225 272 216 272C207 272 205 259 216 242Z" fill="#4299C9" />
      <path d="M252 234C263 251 261 264 252 264C243 264 241 251 252 234Z" fill="#78B4DB" />
      <g>
        <path d="M34 262V196Q34 188 44 188H66Q76 188 76 196V262Z" fill="#EE4B55" />
        <path d="M62 188H66Q76 188 76 196V262H62Z" fill="#BF2F40" />
        <rect x="46" y="174" width="18" height="15" fill="#2B3250" />
        <rect x="34" y="210" width="42" height="24" fill="#FFFFFF" />
      </g>
    </Drawing>
  )
}
