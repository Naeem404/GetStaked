import { StyleSheet } from 'react-native';
import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { color } from '@/constants/design';
import { PENCIL_RING } from './pencil-ring';

// How long the line is on its 520 x 520 canvas.
const LENGTH = 1630;
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The red pencil's circle. `drawn` goes from 0, nothing, to 1, all the way round. */
export function Pencil({ drawn }: { drawn: SharedValue<number> }) {
  const line = useAnimatedProps(() => ({
    strokeDashoffset: LENGTH * (1 - drawn.get()),
    // A round cap would leave a dot when there is no line.
    strokeOpacity: drawn.get() > 0.001 ? 1 : 0,
  }));
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 520 520">
      <AnimatedPath
        animatedProps={line}
        d={PENCIL_RING}
        fill="none"
        stroke={color.pencil}
        strokeWidth={12}
        strokeLinecap="round"
        strokeDasharray={[LENGTH, LENGTH * 2]}
      />
    </Svg>
  );
}

/** The same circle, already drawn. */
export function PencilMark() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 520 520" preserveAspectRatio="none">
      <Path d={PENCIL_RING} fill="none" stroke={color.pencil} strokeWidth={11} strokeLinecap="round" />
    </Svg>
  );
}
