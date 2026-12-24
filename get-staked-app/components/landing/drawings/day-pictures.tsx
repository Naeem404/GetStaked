import { Drawing, type DrawingProps } from "./drawing"

export function SunriseShoeDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 320 360" fit="xMidYMax slice" label="A running shoe on a path at sunrise" {...props}>
      <circle cx="106" cy="112" r="56" fill="#FFF1D6" opacity=".7" />
      <circle cx="106" cy="112" r="38" fill="#F6B545" />
      <path d="M0 170L60 104L104 146L166 70L226 142L268 112L320 170V360H0Z" fill="#F7B79C" />
      <path d="M0 200C50 176 104 206 160 190S270 180 320 200V360H0Z" fill="#EE9A8B" />
      <path d="M0 262C80 250 240 274 320 262V360H0Z" fill="#2FA394" />
      <path d="M0 312C90 302 230 322 320 312V360H0Z" fill="#4C5678" />
      <path d="M20 334H70V341H20ZM250 334H300V341H250Z" fill="#fff" />
      <ellipse cx="160" cy="326" rx="104" ry="9" fill="#1B2033" opacity=".35" />
      <g transform="translate(10 118) scale(.8)">
        <path d="M68 144C92 160 124 154 140 122L232 182C266 196 302 196 310 220Q314 236 306 244H70Q58 192 68 144Z" fill="#EE4B55" />
        <path d="M68 144C92 160 124 154 140 122L158 134C142 176 104 190 66 182Z" fill="#BF2F40" />
        <path d="M234 184C266 196 302 196 310 220Q312 230 310 236C280 236 246 220 234 184Z" fill="#FF8087" />
        <path d="M62 236H312Q322 248 310 262H78Q60 262 62 236Z" fill="#fff" />
        <path d="M66 254H316Q314 262 304 262H78Q68 262 66 254Z" fill="#C9D1E6" />
        <path d="M152 164L176 142M172 178L196 156M192 191L216 169" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
        <path d="M96 214C130 220 160 210 190 214S230 222 252 214" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
      </g>
    </Drawing>
  )
}

export function PhonePhotoDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 320 360" fit="xMidYMax slice" label="A phone taking a photo of the running shoe" {...props}>
      <path d="M36 74c10 -14 30 -14 40 -2c12 -8 30 0 32 14H26c0 -8 4 -12 10 -12ZM226 44c8 -12 26 -12 34 -2c10 -6 24 0 26 12H218c0 -6 2 -10 8 -10Z" fill="#fff" />
      <path d="M0 170L60 104L104 146L166 70L226 142L268 112L320 170V360H0Z" fill="#93C7E8" />
      <path d="M0 200C50 176 104 206 160 190S270 180 320 200V360H0Z" fill="#73B1DA" />
      <path d="M0 262C80 250 240 274 320 262V360H0Z" fill="#2FA394" />
      <path d="M0 312C90 302 230 322 320 312V360H0Z" fill="#1C7369" />
      <ellipse cx="168" cy="338" rx="84" ry="9" fill="#1B2033" opacity=".3" />
      <g transform="rotate(5 160 200)">
        <rect x="88" y="66" width="148" height="272" rx="22" fill="#2B3250" />
        <rect x="82" y="64" width="148" height="272" rx="22" fill="#1B2033" />
        <rect x="91" y="74" width="130" height="252" rx="14" fill="#0E1220" />
        <svg x="91" y="100" width="130" height="156" viewBox="90 0 250 300" preserveAspectRatio="xMidYMid slice">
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
        </svg>
        <path d="M99 118V108H109M213 118V108H203M99 238V248H109M213 238V248H203" fill="none" stroke="#fff" strokeWidth="3" />
        <circle cx="156" cy="290" r="19" fill="none" stroke="#fff" strokeWidth="4" />
        <circle cx="156" cy="290" r="13" fill="#EE4B55" />
        <rect x="138" y="82" width="36" height="8" rx="4" fill="#2B3250" />
      </g>
      <g transform="translate(238 92) rotate(8)">
        <rect x="-27" y="-27" width="54" height="54" rx="12" fill="#27B064" stroke="#fff" strokeWidth="6" />
        <path d="M-12 1L-3 10L14 -9" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </Drawing>
  )
}

export function FriendsDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 320 360" fit="xMidYMax slice" label="Three friends at sunset" {...props}>
      <circle cx="236" cy="142" r="44" fill="#FFD98A" />
      <path d="M0 170L60 104L104 146L166 70L226 142L268 112L320 170V360H0Z" fill="#C94A5E" />
      <path d="M0 200C50 176 104 206 160 190S270 180 320 200V360H0Z" fill="#A93C58" />
      <path d="M0 262C80 250 240 274 320 262V360H0Z" fill="#7E3352" />
      <path d="M0 312C90 302 230 322 320 312V360H0Z" fill="#5E2B4A" />
      <g transform="translate(76 204) scale(1.02)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#F6B545" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#D48E1C" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#8D5A3B" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity=".12" />
        <ellipse cx="0" cy="4" rx="27" ry="32" fill="#8D5A3B" />
        <path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#1B2033" />
        <path d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17" fill="none" stroke="#1B2033" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g transform="translate(246 208) scale(1.02)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#2FA394" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#1C7369" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#F2C2A0" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity=".12" />
        <path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#B4552D" />
        <ellipse cx="0" cy="4" rx="27" ry="32" fill="#F2C2A0" />
        <path d="M-29 2C-32 -44 32 -44 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#B4552D" />
        <path d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17" fill="none" stroke="#1B2033" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <g transform="translate(160 196) scale(1.28)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#E9EEF8" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#C9D1E6" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#D99A6C" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity=".12" />
        <ellipse cx="0" cy="4" rx="27" ry="32" fill="#D99A6C" />
        <circle cx="0" cy="-42" r="14" fill="#2B2033" />
        <path d="M-29 2C-32 -42 32 -42 29 2C20 -16 -20 -16 -29 2Z" fill="#2B2033" />
        <path d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17" fill="none" stroke="#1B2033" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    </Drawing>
  )
}

export function MidnightHouseDrawing(props: DrawingProps) {
  return (
    <Drawing viewBox="0 0 320 360" fit="xMidYMax slice" label="A house at midnight with windows lit green like a streak grid" {...props}>
      <circle cx="30" cy="60" r="1.8" fill="#fff" />
      <circle cx="62" cy="24" r="2.6" fill="#fff" />
      <circle cx="120" cy="40" r="1.8" fill="#fff" />
      <circle cx="206" cy="22" r="2.6" fill="#fff" />
      <circle cx="292" cy="96" r="1.8" fill="#fff" />
      <circle cx="22" cy="122" r="2.6" fill="#fff" />
      <circle cx="284" cy="30" r="1.8" fill="#fff" />
      <circle cx="150" cy="14" r="2.6" fill="#fff" />
      <path d="M262 40A27 27 0 1 0 284 78A23 23 0 1 1 262 40Z" fill="#FFE9B4" />
      <path d="M0 170L60 104L104 146L166 70L226 142L268 112L320 170V360H0Z" fill="#2B3456" />
      <path d="M0 200C50 176 104 206 160 190S270 180 320 200V360H0Z" fill="#242C4A" />
      <path d="M0 262C80 250 240 274 320 262V360H0Z" fill="#1C5C58" />
      <path d="M0 312C90 302 230 322 320 312V360H0Z" fill="#153F44" />
      <path d="M90 82H226V318H90Z" fill="#12172A" />
      <path d="M226 82L244 94V318H226Z" fill="#0B0F1D" />
      <path d="M84 74H232V86H84Z" fill="#4C5678" />
      <rect x="103" y="98" width="21" height="21" rx="4" fill="#1B7F50" />
      <rect x="133" y="98" width="21" height="21" rx="4" fill="#27B064" />
      <rect x="163" y="98" width="21" height="21" rx="4" fill="#1B7F50" />
      <rect x="193" y="98" width="21" height="21" rx="4" fill="#2A3048" />
      <rect x="103" y="130" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="133" y="130" width="21" height="21" rx="4" fill="#27B064" />
      <rect x="163" y="130" width="21" height="21" rx="4" fill="#1B7F50" />
      <rect x="193" y="130" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="103" y="162" width="21" height="21" rx="4" fill="#2A3048" />
      <rect x="133" y="162" width="21" height="21" rx="4" fill="#27B064" />
      <rect x="163" y="162" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="193" y="162" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="103" y="194" width="21" height="21" rx="4" fill="#27B064" />
      <rect x="133" y="194" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="163" y="194" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="193" y="194" width="21" height="21" rx="4" fill="#1B7F50" />
      <rect x="103" y="226" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="133" y="226" width="21" height="21" rx="4" fill="#27B064" />
      <rect x="163" y="226" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="193" y="226" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="103" y="258" width="21" height="21" rx="4" fill="#27B064" />
      <rect x="133" y="258" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="163" y="258" width="21" height="21" rx="4" fill="#5BE88C" />
      <rect x="193" y="258" width="21" height="21" rx="4" fill="#27B064" />
      <path d="M146 292H172V318H146Z" fill="#F6B545" />
      <path d="M128 318H190L214 338H104Z" fill="#F6B545" opacity=".25" />
      <path d="M52 318V292M270 318V286" stroke="#0B0F1D" strokeWidth="6" />
      <circle cx="52" cy="276" r="22" fill="#1C7369" />
      <circle cx="270" cy="270" r="24" fill="#1C7369" />
    </Drawing>
  )
}
