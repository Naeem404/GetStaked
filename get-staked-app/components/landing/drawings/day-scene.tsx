/** How bright each window gets at midnight: 0 stays dark. The last one is today's square. */
const WINDOWS = [
  1, 2, 1, 0, 2,
  2, 3, 1, 2, 3,
  0, 2, 3, 2, 1,
  3, 2, 2, 3, 2,
  1, 3, 3, 2, 3,
  2, 3, 2, 3, 2,
]

/** Everything in the day scene. DayScroll finds the moving pieces by their data-part names. */
export function DaySceneDrawing({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1280 720" className={className}>
      <g data-part="stars" opacity="0">
        <circle cx="80" cy="90" r="3" fill="#fff" />
        <circle cx="210" cy="40" r="2" fill="#fff" />
        <circle cx="420" cy="70" r="2" fill="#fff" />
        <circle cx="560" cy="150" r="3" fill="#fff" />
        <circle cx="640" cy="50" r="2" fill="#fff" />
        <circle cx="720" cy="120" r="2" fill="#fff" />
        <circle cx="770" cy="210" r="3" fill="#fff" />
        <circle cx="1100" cy="60" r="2" fill="#fff" />
        <circle cx="1240" cy="120" r="2" fill="#fff" />
        <circle cx="1200" cy="220" r="3" fill="#fff" />
        <circle cx="1130" cy="170" r="2" fill="#fff" />
        <circle cx="500" cy="240" r="2" fill="#fff" />
        <circle cx="340" cy="180" r="3" fill="#fff" />
        <circle cx="1060" cy="40" r="2" fill="#fff" />
      </g>
      <g data-part="moon" transform="translate(1160 520)" opacity="0">
        <path d="M6 -44A46 46 0 1 0 44 22A38 38 0 1 1 6 -44Z" fill="#FFE9B4" />
      </g>
      <g data-part="sun" transform="translate(690 330)">
        <circle r="82" fill="#FFF1D6" opacity=".6" />
        <circle r="56" fill="#F6B545" />
      </g>
      <g data-part="clouds" opacity="0">
        <path transform="translate(560 110) scale(1)" d="M10 40c14 -22 42 -22 56 -4c18 -14 44 -2 48 20c14 0 22 10 20 18H-4c0 -18 2 -30 14 -34Z" fill="#fff" />
        <path transform="translate(1090 190) scale(0.8)" d="M10 40c14 -22 42 -22 56 -4c18 -14 44 -2 48 20c14 0 22 10 20 18H-4c0 -18 2 -30 14 -34Z" fill="#fff" />
        <path transform="translate(690 250) scale(0.55)" d="M10 40c14 -22 42 -22 56 -4c18 -14 44 -2 48 20c14 0 22 10 20 18H-4c0 -18 2 -30 14 -34Z" fill="#fff" />
      </g>
      <g data-stretch="">
        <path data-part="far" d="M-120 520L60 452L150 486L300 420L430 478L560 400L660 440L800 292L900 390L1010 250L1130 372L1230 300L1480 440V800H-120Z" fill="#F7B79C" />
        <path data-part="near" d="M-120 548C80 500 260 560 460 520S800 452 980 494S1280 470 1480 520V1500H-120Z" fill="#EE9A8B" />
        <path data-part="grd" d="M-120 592C160 560 420 612 720 584S1200 566 1480 598V1500H-120Z" fill="#2FA394" />
      </g>
      <g data-part="house" transform="translate(0 640)">
        <path d="M800 150H1076V670H800Z" fill="#12172A" />
        <path d="M1076 150L1106 172V670H1076Z" fill="#0B0F1D" />
        <path d="M790 136H1086V156H790Z" fill="#4C5678" />
        {WINDOWS.map((shade, i) => (
          <rect
            key={i}
            data-window={shade}
            x={834 + (i % 5) * 44}
            y={184 + Math.floor(i / 5) * 56}
            width="32"
            height="32"
            rx="6"
            fill="#2A3048"
          />
        ))}
        <path d="M912 584H964V656H912Z" fill="#F6B545" />
        <path d="M730 670V600M1156 670V590" stroke="#0B0F1D" strokeWidth="10" />
        <circle cx="730" cy="570" r="44" fill="#1C7369" />
        <circle cx="1156" cy="556" r="50" fill="#1C7369" />
      </g>
      <g data-stretch="">
        <path data-part="frt" d="M-120 640C200 622 520 656 820 636S1240 630 1480 646V1500H-120Z" fill="#4C5678" />
      </g>
      <g data-part="shoe">
        <path data-part="dash" d="M640 688H740V699H640ZM1060 688H1160V699H1060Z" fill="#fff" />
        <ellipse cx="900" cy="668" rx="150" ry="12" fill="#1B2033" opacity=".35" />
        <g transform="translate(695 379) scale(1.1)">
          <path d="M68 144C92 160 124 154 140 122L232 182C266 196 302 196 310 220Q314 236 306 244H70Q58 192 68 144Z" fill="#EE4B55" />
          <path d="M68 144C92 160 124 154 140 122L158 134C142 176 104 190 66 182Z" fill="#BF2F40" />
          <path d="M234 184C266 196 302 196 310 220Q312 230 310 236C280 236 246 220 234 184Z" fill="#FF8087" />
          <path d="M62 236H312Q322 248 310 262H78Q60 262 62 236Z" fill="#fff" />
          <path d="M66 254H316Q314 262 304 262H78Q68 262 66 254Z" fill="#C9D1E6" />
          <path d="M152 164L176 142M172 178L196 156M192 191L216 169" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
          <path d="M96 214C130 220 160 210 190 214S230 222 252 214" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
        </g>
      </g>
      <g data-part="friends">
        <g data-friend="" transform="translate(0 460)">
          <g transform="translate(752 470) scale(1.6)">
            <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V420H-62Z" fill="#F6B545" />
            <path d="M22 51C48 58 62 76 62 130V420H34V130C36 96 32 70 22 51Z" fill="#D48E1C" />
            <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#8D5A3B" />
            <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity=".12" />
            <ellipse cx="0" cy="4" rx="27" ry="32" fill="#8D5A3B" />
            <path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#1B2033" />
            <path d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17" fill="none" stroke="#1B2033" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </g>
        <g data-friend="" transform="translate(0 460)">
          <g transform="translate(1048 476) scale(1.6)">
            <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V420H-62Z" fill="#2FA394" />
            <path d="M22 51C48 58 62 76 62 130V420H34V130C36 96 32 70 22 51Z" fill="#1C7369" />
            <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#F2C2A0" />
            <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity=".12" />
            <path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#B4552D" />
            <ellipse cx="0" cy="4" rx="27" ry="32" fill="#F2C2A0" />
            <path d="M-29 2C-32 -44 32 -44 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#B4552D" />
            <path d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17" fill="none" stroke="#1B2033" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </g>
        <g data-friend="" transform="translate(0 460)">
          <g transform="translate(900 446) scale(2.05)">
            <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V420H-62Z" fill="#E9EEF8" />
            <path d="M22 51C48 58 62 76 62 130V420H34V130C36 96 32 70 22 51Z" fill="#C9D1E6" />
            <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#D99A6C" />
            <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity=".12" />
            <ellipse cx="0" cy="4" rx="27" ry="32" fill="#D99A6C" />
            <circle cx="0" cy="-42" r="14" fill="#2B2033" />
            <path d="M-29 2C-32 -42 32 -42 29 2C20 -16 -20 -16 -29 2Z" fill="#2B2033" />
            <path d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17" fill="none" stroke="#1B2033" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </g>
      </g>
      <g data-part="phone" transform="translate(0 760)">
        <path fillRule="evenodd" d="M762 62H1038Q1074 62 1074 98V650Q1074 686 1038 686H762Q726 686 726 650V98Q726 62 762 62ZM748 142V560H1052V142Z" fill="#12172A" />
        <path d="M1038 62H1046Q1082 62 1082 98V650Q1082 686 1046 686H1038Q1074 686 1074 650V98Q1074 62 1038 62Z" fill="#4C5678" />
        <rect x="858" y="92" width="84" height="16" rx="8" fill="#2B3250" />
        <path d="M766 184V160H790M1034 184V160H1010M766 518V542H790M1034 518V542H1010" fill="none" stroke="#fff" strokeWidth="6" />
        <circle cx="900" cy="622" r="38" fill="none" stroke="#fff" strokeWidth="7" />
        <circle data-part="shutter" cx="900" cy="622" r="27" fill="#EE4B55" />
        <rect data-part="flash" x="748" y="142" width="304" height="418" fill="#fff" opacity="0" />
      </g>
      <g data-part="badge" transform="translate(1066 130) scale(0)">
        <rect x="-46" y="-46" width="92" height="92" rx="18" fill="#27B064" stroke="#fff" strokeWidth="9" />
        <path data-part="tick" d="M-20 2L-5 17L24 -15" fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}
