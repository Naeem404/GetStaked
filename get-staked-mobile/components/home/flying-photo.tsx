import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { color } from '@/constants/design';
import type { Box } from './camera-panel';

const FLIGHT_MS = 1050;

interface Props {
  uri: string;
  from: Box;
  to: Box;
  onLand: () => void;
}

/** Today's photo, shrinking into today's square and turning green on the way. */
export function FlyingPhoto({ uri, from, to, onLand }: Props) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withTiming(1, { duration: FLIGHT_MS, easing: Easing.inOut(Easing.sin) }, (finished) => {
        if (finished) scheduleOnRN(onLand);
      }),
    );
    // Runs once: the photo flies as soon as it's on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Shrink by a constant ratio and tie the path to the size: one unbroken move.
  const end = to.width / from.width;
  const trimmed = (from.height - from.width) / 2;
  const fromX = from.x + from.width / 2;
  const fromY = from.y + from.height / 2;
  const toX = to.x + to.width / 2;
  const toY = to.y + to.height / 2;

  const shape = useAnimatedStyle(() => {
    const e = t.get();
    const scale = Math.pow(end, e);
    const left = (scale - end) / (1 - end);
    const height = from.height - 2 * trimmed * Math.min(1, e * 1.8);
    return {
      height,
      borderRadius: from.width * 0.2 * e,
      transform: [
        { translateX: toX + (fromX - toX) * left - from.width / 2 },
        { translateY: toY + (fromY - toY) * left - height / 2 },
        { scale },
      ],
    };
  });
  const inside = useAnimatedStyle(() => ({ top: -trimmed * Math.min(1, t.get() * 1.8) }));
  const green = useAnimatedStyle(() => ({ opacity: interpolate(t.get(), [0.55, 0.9], [0, 1], 'clamp') }));

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.photo, { width: from.width }, shape]}>
        <Animated.View
          style={[{ position: 'absolute', left: 0, width: from.width, height: from.height }, inside]}
        >
          <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color.green }, green]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({ photo: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' } });
