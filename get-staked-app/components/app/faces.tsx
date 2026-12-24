// The faces players can pick in the mobile app, saved in their profile as "face:maya".
const FACES = {
  maya: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#F6B545" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#D48E1C" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#8D5A3B" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <ellipse cy={4} rx={27} ry={32} fill="#8D5A3B" />
        <circle cy={-42} r={14} fill="#1B2033" />
        <path d="M-29 2C-32 -42 32 -42 29 2C20 -16 -20 -16 -29 2Z" fill="#1B2033" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  jordan: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#2FA394" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#1C7369" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#F2C2A0" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <ellipse cy={4} rx={27} ry={32} fill="#F2C2A0" />
        <path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#B4552D" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  sam: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#EE4B55" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#BF2F40" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#D99A6C" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#2B2033" />
        <ellipse cy={4} rx={27} ry={32} fill="#D99A6C" />
        <path d="M-29 2C-30 -36 30 -36 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#2B2033" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  you: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#E9EEF8" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#C9D1E6" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#C98A5E" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <ellipse cy={4} rx={27} ry={32} fill="#C98A5E" />
        <path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#2B2033" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  ines: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#78B4DB" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#4C5678" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#EBB590" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#5A3423" />
        <ellipse cy={4} rx={27} ry={32} fill="#EBB590" />
        <path d="M-29 2C-30 -36 30 -36 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#5A3423" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  leo: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#9CCDEB" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#78B4DB" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#8D5A3B" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <ellipse cy={4} rx={27} ry={32} fill="#8D5A3B" />
        <path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#1B2033" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  tess: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#2B3250" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#1B2033" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#F2C2A0" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <ellipse cy={4} rx={27} ry={32} fill="#F2C2A0" />
        <circle cy={-42} r={14} fill="#D48E1C" />
        <path d="M-29 2C-32 -42 32 -42 29 2C20 -16 -20 -16 -29 2Z" fill="#D48E1C" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
  noor: (
    <>
      <g transform="translate(0 -10) scale(0.82)">
        <path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#7AD0C2" />
        <path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#2FA394" />
        <path d="M-13 30H13V52Q0 66 -13 52Z" fill="#C98A5E" />
        <path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#1B2033" />
        <ellipse cy={4} rx={27} ry={32} fill="#C98A5E" />
        <path d="M-29 2C-30 -36 30 -36 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#1B2033" />
        <path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </g>
    </>
  ),
}

export type FaceName = keyof typeof FACES
export const FACE_NAMES = Object.keys(FACES) as FaceName[]

export function Face({ who }: { who: FaceName }) {
  return (
    <svg viewBox="-46 -58 92 92" aria-hidden="true">
      {FACES[who]}
    </svg>
  )
}
