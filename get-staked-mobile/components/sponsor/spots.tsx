import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { color } from '@/constants/design';

export const OUT = '#2B3250';

/** Ten squares to a row, or twenty small ones once there are more than 80. */
function sizes(count: number, width: number, gap: number) {
  const many = count > 80;
  const across = many ? 20 : 10;
  const space = many ? 4 : gap;
  const size = (width - space * (across - 1)) / across;
  return { many, space, box: { width: size, height: size, borderRadius: many ? 4 : gap + 1 } };
}

interface SpotsProps {
  still: number;
  out: number;
  empty: number;
  width: number;
}

/** A square for each spot in a challenge. */
export function Spots({ still, out, empty, width }: SpotsProps) {
  const { space, box } = sizes(still + out + empty, width, 6);
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.grid, { gap: space }]}
    >
      {Array.from({ length: still + out + empty }, (_, i) => (
        <View
          key={i}
          style={[
            box,
            i < still
              ? { backgroundColor: color.green }
              : i < still + out
                ? { backgroundColor: OUT }
                : styles.empty,
          ]}
        />
      ))}
    </View>
  );
}

/** A square for every prize, turning green one after another. */
export function Prizes({ count, width }: { count: number; width: number }) {
  const { many, space, box } = sizes(count, width, 7);
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.grid, { gap: space }]}
    >
      {Array.from({ length: count }, (_, i) => (
        <Prize key={i} box={box} wait={250 + i * (many ? 8 : 22)} />
      ))}
    </View>
  );
}

function Prize({ box, wait }: { box: object; wait: number }) {
  const still = useReducedMotion();
  const lit = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) lit.set(withDelay(wait, withTiming(1, { duration: 400 })));
  }, [still, lit, wait]);
  const look = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(lit.get(), [0, 1], [color.dark, color.green]),
  }));
  return <Animated.View style={[box, look]} />;
}

const styles = StyleSheet.create({
  // A hair wider than its row, so rounding never drops the last square to the next line.
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginRight: -1 },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#7C88AB' },
});
