// From the design. Drawn on a 360 x 300 canvas.
import { G, Path, Rect } from 'react-native-svg';
import { RunArt } from './run';

/** The running shoe with a watch beside it, for sponsored fitness challenges. */
export function RunWatchArt() {
  return (
    <G>
      <RunArt />
      <G transform="translate(46 226) rotate(-14)">
        <Path d="M-12 -46H12V46H-12Z" fill="#2B3250" />
        <Rect x={-22} y={-25} width={44} height={50} rx={11} fill="#1B2033" />
        <Rect x={-16} y={-19} width={32} height={38} rx={6} fill="#E9EEF8" />
        <Path
          d="M-8 2l6 7 11-15"
          fill="none"
          stroke="#1B7F50"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </G>
  );
}
