// Generated from the design. Drawn on a 360 x 300 canvas.
import { Circle, ClipPath, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useDrawingId } from './use-drawing-id';

export function GymArt() {
  const id = useDrawingId();
  return (
    <G>
      <Rect width={360} height={300} fill="#2B3250" />
      <ClipPath id={`${id}a0`}>
        <Rect x={34} y={0} width={292} height={176} />
      </ClipPath>
      <G clipPath={`url(#${id}a0)`}>
        <G transform="translate(14 0)">
          <Rect width={360} height={196} fill="#D8EDFA" />
          <Rect width={360} height={80.96} fill="#C6E4F7" />
          <Path
            d="M28.8 68.01c14 -20 40 -20 52 -4c16 -12 40 -4 44 12c14 0 20 10 18 16H18c0 -14 8 -22 10.8 -24Z"
            fill="#fff"
            opacity={0.85}
          />
          <Path
            d="M223.2 97.152c10 -14 30 -14 40 -2c14 -8 32 0 34 12H212.4c0 -6 6 -10 10.8 -10Z"
            fill="#fff"
            opacity={0.85}
          />
          <Path
            d="M0 145.728L50.4 100.39L86.4 129.54L144 80.96L201.6 132.77L252 103.63L309.6 139.25L360 113.34V196H0Z"
            fill="#AFD5EE"
          />
          <Path d="M144 80.96L201.6 132.77L180 129.54L165.6 116.58L151.2 123.06Z" fill="#C9E4F5" />
          <Path d="M0 161.92C54 139.25 108 155.44 162 145.728S288 136.01 360 153.824V196H0Z" fill="#8FC2E2" />
        </G>
      </G>
      <Path
        d="M131 0V176M229 0V176"
        fill="none"
        stroke="#4C5678"
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect x={0} y={172} width={360} height={10} fill="#4C5678" />
      <Rect y={226} width={360} height={74} fill="#1B2033" />
      <Ellipse cx={302.8} cy={233.32} rx={37.4} ry={6.8} fill="#1B2033" opacity={0.28} />
      <ClipPath id={`${id}a1`}>
        <Circle cx={296} cy={200} r={34} />
      </ClipPath>
      <G clipPath={`url(#${id}a1)`}>
        <Circle cx={296} cy={200} r={34} fill="#1C7369" />
        <Circle cx={288.52} cy={193.2} r={34} fill="#2FA394" />
        <Path
          d="M262 196.6Q296 211.9 330 196.6M262 210.2Q296 225.5 330 210.2"
          fill="none"
          stroke="#1C7369"
          strokeWidth={2.38}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      <Path
        d="M274.92 189.8Q280.7 178.92 291.92 176.88"
        fill="none"
        stroke="#7AD0C2"
        strokeWidth={4.42}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Ellipse cx={150} cy={256} rx={104} ry={14} fill="#0B0E1A" opacity={0.6} />
      <Path
        d="M104 142C82 56 206 56 184 142"
        fill="none"
        stroke="#C9D1E6"
        strokeWidth={21}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M100 126C88 68 150 56 174 84"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M144 112C214 112 232 172 218 218Q210 254 184 256H104Q78 254 70 218C56 172 74 112 144 112Z"
        fill="#EE4B55"
      />
      <Path
        d="M168 116C216 128 230 176 218 218Q210 254 184 256H160C204 226 206 154 168 116Z"
        fill="#BF2F40"
      />
      <Path
        d="M86 178C86 152 98 138 114 132"
        fill="none"
        stroke="#FF8087"
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <G transform="translate(262 250) scale(1.25) rotate(-4)">
        <Rect x={-20} y={-4} width={40} height={8} fill="#C9D1E6" />
        <Rect x={-20} y={-4} width={40} height={3} fill="#fff" />
        <G transform="scale(-1 1)">
          <Rect x={16} y={-16} width={13} height={32} rx={4} fill="#4C5678" />
          <Rect x={29} y={-12} width={8} height={24} rx={3} fill="#4C5678" />
          <Rect x={16} y={-16} width={13} height={10} rx={4} fill="#7C88AB" />
        </G>
        <G transform="scale(1 1)">
          <Rect x={16} y={-16} width={13} height={32} rx={4} fill="#4C5678" />
          <Rect x={29} y={-12} width={8} height={24} rx={3} fill="#4C5678" />
          <Rect x={16} y={-16} width={13} height={10} rx={4} fill="#7C88AB" />
        </G>
      </G>
    </G>
  );
}
