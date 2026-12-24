import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { useDrawingId } from '@/components/drawings/use-drawing-id';
import { color } from '@/constants/design';
import { Sprockets } from './sprockets';
import { Body } from './text';

const W = 236;
const H = 156;
// The drawing is 360 x 300, cropped to fill the frame.
const SCALE = W / 360;
const PLACE = `translate(0 ${(H - 300 * SCALE) / 2}) scale(${SCALE})`;
const WHOLE = `M0 0H${W}V${H}H0Z`;

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface Props {
  width: number;
  lift: number;
  negative: ReactNode;
  photo: ReactNode;
  caption: string;
  next: string;
  /** How much of the photo has developed, 0 to 1. */
  goal: number;
}

/** A strip of film whose middle photo develops from the bottom up, with a ripple that settles. */
export function DevelopingFilm({ width, lift, negative, photo, caption, next, goal }: Props) {
  const id = useDrawingId();
  const still = useReducedMotion();
  const target = useSharedValue(goal);
  const at = useSharedValue(still ? goal : 0);
  const speed = useSharedValue(0);
  const clock = useSharedValue(0);

  const stop = () => frame.setActive(false);
  const frame = useFrameCallback(({ timeSincePreviousFrame, timestamp }) => {
    const dt = Math.min(50, timeSincePreviousFrame ?? 16);
    const gap = target.get() - at.get();
    at.set(at.get() + gap * (1 - Math.exp(-dt / 240)));
    speed.set(speed.get() + (Math.min(1, Math.abs(gap) * 5) - speed.get()) * (1 - Math.exp(-dt / 200)));
    clock.set(timestamp);
    if (Math.abs(gap) < 0.001 && speed.get() < 0.01) scheduleOnRN(stop);
  }, false);

  useEffect(() => {
    target.set(goal);
    if (still) at.set(goal);
    else frame.setActive(true);
  }, [goal, still, target, at, frame]);

  const edge = useAnimatedProps(() => {
    const done = at.get();
    if (done > 0.998) return { d: WHOLE };
    const y = H * (1 - done);
    const a = speed.get() * 6;
    let d = `M0 ${H}`;
    for (let i = 0; i <= 20; i++) {
      d += `L${((W * i) / 20).toFixed(1)} ${(y + Math.sin(i * 0.6 + clock.get() / 170) * a).toFixed(1)}`;
    }
    return { d: `${d}L${W} ${H}Z` };
  });

  return (
    <View
      style={[styles.film, { height: 300 + lift }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Sprockets width={width} hole={11} gap={14} height={11} top={78 + lift} />
      <Sprockets width={width} hole={11} gap={14} height={11} top={281 + lift} />
      <View style={[styles.frames, { top: 97 + lift, left: (width - (W * 3 + 24)) / 2 }]}>
        <View style={styles.frame} />
        <View style={styles.frame}>
          <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
            <Defs>
              <ClipPath id={id}>
                <AnimatedPath animatedProps={edge} d={still ? undefined : `M0 ${H}H${W}V${H}Z`} />
              </ClipPath>
            </Defs>
            <G transform={PLACE}>{negative}</G>
            <G clipPath={`url(#${id})`}>
              <G transform={PLACE}>{photo}</G>
            </G>
          </Svg>
          <Caption>{caption}</Caption>
        </View>
        <View style={styles.frame}>
          <Caption>{next}</Caption>
        </View>
      </View>
    </View>
  );
}

function Caption({ children }: { children: string }) {
  return (
    <Body size={14} weight="semi" tint={color.amber} style={styles.caption} maxFontSizeMultiplier={1}>
      {children}
    </Body>
  );
}

const styles = StyleSheet.create({
  film: { backgroundColor: color.ink, overflow: 'hidden' },
  frames: { position: 'absolute', flexDirection: 'row', gap: 12 },
  frame: { width: W, height: H, backgroundColor: color.dark },
  caption: { position: 'absolute', left: 2, top: H + 2 },
});
