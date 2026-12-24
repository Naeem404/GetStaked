// Generated from the design.
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const FACES = {
  maya: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#F6B545" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#D48E1C" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#8D5A3B" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Ellipse cy={4} rx={27} ry={32} fill="#8D5A3B" />
        <Circle cy={-42} r={14} fill="#1B2033" />
        <Path d="M-29 2C-32 -42 32 -42 29 2C20 -16 -20 -16 -29 2Z" fill="#1B2033" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  jordan: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#2FA394" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#1C7369" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#F2C2A0" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Ellipse cy={4} rx={27} ry={32} fill="#F2C2A0" />
        <Path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#B4552D" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  sam: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#EE4B55" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#BF2F40" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#D99A6C" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#2B2033" />
        <Ellipse cy={4} rx={27} ry={32} fill="#D99A6C" />
        <Path d="M-29 2C-30 -36 30 -36 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#2B2033" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  you: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#E9EEF8" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#C9D1E6" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#C98A5E" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Ellipse cy={4} rx={27} ry={32} fill="#C98A5E" />
        <Path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#2B2033" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  ines: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#78B4DB" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#4C5678" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#EBB590" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#5A3423" />
        <Ellipse cy={4} rx={27} ry={32} fill="#EBB590" />
        <Path d="M-29 2C-30 -36 30 -36 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#5A3423" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  leo: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#9CCDEB" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#78B4DB" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#8D5A3B" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Ellipse cy={4} rx={27} ry={32} fill="#8D5A3B" />
        <Path d="M-30 4C-36 -44 34 -46 30 4L24 -10C10 -8 -8 -12 -18 -20Z" fill="#1B2033" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  tess: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#2B3250" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#1B2033" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#F2C2A0" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Ellipse cy={4} rx={27} ry={32} fill="#F2C2A0" />
        <Circle cy={-42} r={14} fill="#D48E1C" />
        <Path d="M-29 2C-32 -42 32 -42 29 2C20 -16 -20 -16 -29 2Z" fill="#D48E1C" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
  noor: (
    <>
      <G transform="translate(0 -10) scale(0.82)">
        <Path d="M-62 130C-62 66 -36 48 0 48S62 66 62 130V200H-62Z" fill="#7AD0C2" />
        <Path d="M22 51C48 58 62 76 62 130V200H34V130C36 96 32 70 22 51Z" fill="#2FA394" />
        <Path d="M-13 30H13V52Q0 66 -13 52Z" fill="#C98A5E" />
        <Path d="M-13 38Q0 48 13 38V46Q0 56 -13 46Z" fill="#000" opacity={0.12} />
        <Path d="M-36 -2C-40 -46 40 -46 36 -2L40 48H-40Z" fill="#1B2033" />
        <Ellipse cy={4} rx={27} ry={32} fill="#C98A5E" />
        <Path d="M-29 2C-30 -36 30 -36 29 2C18 -6 6 -14 0 -20C-6 -10 -18 -4 -29 2Z" fill="#1B2033" />
        <Path
          d="M-14 6Q-10 2 -6 6M6 6Q10 2 14 6M-8 17Q0 25 8 17"
          fill="none"
          stroke="#1B2033"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </G>
    </>
  ),
};

export type FaceName = keyof typeof FACES;
export const FACE_NAMES = Object.keys(FACES) as FaceName[];

export function Face({ who, size, back = '#BFE1F7' }: { who: FaceName; size: number; back?: string }) {
  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: back }}
    >
      <Svg width={size} height={size} viewBox="-46 -58 92 92">
        {FACES[who]}
      </Svg>
    </View>
  );
}
