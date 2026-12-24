import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path, Rect } from 'react-native-svg';
import { GymScene } from '@/components/drawings/gym-scene';
import { ReadArt } from '@/components/drawings/read';
import { RunArt } from '@/components/drawings/run';
import { Art } from '@/components/kit/art';
import { Button, Tick } from '@/components/kit/buttons';
import { PENCIL_RING } from '@/components/kit/pencil-ring';
import { Sprockets } from '@/components/kit/sprockets';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';

const STEPS = [
  { title: 'Pics or it didn’t happen.', lead: 'Build a daily streak with photo proof.', tint: color.paper },
  {
    title: 'Do the thing. Take a photo.',
    lead: 'Gym, book, run or sketch. One photo a day.',
    tint: color.peach,
  },
  { title: 'AI checks it for you.', lead: 'If it isn’t sure, a friend decides.', tint: color.sky },
  {
    title: 'Your square turns green.',
    lead: 'Finish a pool and a sponsor pays you in SOL. Joining is free.',
    tint: color.amber,
  },
];
const FRAME = 290;
const GAP = 14;
const FILM = 336;
// Everything on the screen except the film, at the design's sizes.
const REST = 508;
const SHORT = 700;

export function Welcome() {
  const frame = useFrame();
  const still = useReducedMotion();
  const [step, setStep] = useState(0);
  const roll = useSharedValue(0);
  const tint = useSharedValue(0);

  useEffect(() => {
    roll.set(withTiming(step, { duration: still ? 0 : 600, easing: Easing.bezier(0.3, 0.7, 0.2, 1) }));
    tint.set(withTiming(step, { duration: still ? 0 : 500, easing: Easing.bezier(0.25, 0.1, 0.25, 1) }));
  }, [step, still, roll, tint]);

  // On a short phone everything tightens up, the film first, so the buttons stay on screen.
  const short = frame.height < SHORT;
  const scale = Math.min(1, Math.max(0.6, (frame.height - REST) / FILM));
  const step_ = (FRAME + GAP) * scale;

  const background = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      tint.get(),
      [0, 1, 2, 3],
      STEPS.map((s) => s.tint),
    ),
  }));
  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: -step_ * roll.get() }] }));

  const move = (by: number) => setStep((now) => Math.min(STEPS.length - 1, Math.max(0, now + by)));
  const swipe = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 24) scheduleOnRN(move, e.translationX < 0 ? 1 : -1);
    });

  return (
    <GestureDetector gesture={swipe}>
      <Animated.View style={[{ flex: 1 }, background]}>
        <StatusBar style="dark" />
        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: frame.backTop + 4,
            paddingBottom: frame.bottom,
            overflow: 'hidden',
          }}
        >
          <Title size={30} leading={1} heading={false}>
            Get Staked
          </Title>

          <View
            style={[styles.film, short && { marginTop: 14, marginBottom: 20 }, { height: FILM * scale }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
          >
            <Sprockets width={frame.width + 40} hole={13} gap={16} height={14} top={8} />
            <Sprockets width={frame.width + 40} hole={13} gap={16} height={14} top={FILM * scale - 22} />
            <Animated.View
              style={[
                styles.roll,
                { left: (frame.width - 390) / 2 + 90, top: 32, height: FILM * scale - 64 },
                strip,
              ]}
            >
              <Still width={FRAME * scale}>
                <Art viewBox="0 150 390 390">
                  <GymScene />
                </Art>
                <Svg style={styles.ring} viewBox="0 0 520 520" preserveAspectRatio="none">
                  <Path
                    d={PENCIL_RING}
                    fill="none"
                    stroke={color.pencil}
                    strokeWidth={11}
                    strokeLinecap="round"
                  />
                </Svg>
              </Still>
              <Still width={FRAME * scale}>
                <Art square>
                  <RunArt />
                </Art>
              </Still>
              <Still width={FRAME * scale}>
                <Art square>
                  <ReadArt />
                </Art>
                <View style={styles.stamp}>
                  <Tick size={36} />
                </View>
              </Still>
              <Still width={FRAME * scale}>
                <Squares />
              </Still>
            </Animated.View>
          </View>

          <View style={{ minHeight: short ? 146 : 176 }} accessibilityLiveRegion="polite" aria-live="polite">
            <Title size={short ? 46 : 58} leading={0.92}>
              {STEPS[step].title}
            </Title>
            <Body size={18} style={{ marginTop: 12 }}>
              {STEPS[step].lead}
            </Body>
          </View>

          <View style={styles.dots}>
            {STEPS.map((_, i) => (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`Step ${i + 1} of ${STEPS.length}`}
                aria-selected={i === step}
                onPress={() => setStep(i)}
                style={styles.dot}
              >
                <View style={[styles.square, i <= step && { backgroundColor: color.green }]} />
              </Pressable>
            ))}
          </View>

          <View style={{ marginTop: 'auto', gap: 10 }}>
            <Button main label="Create account" onPress={() => router.push('/signup')} />
            <Button label="I already have an account" onPress={() => router.push('/login')} />
          </View>
        </ScrollView>
      </Animated.View>
    </GestureDetector>
  );
}

function Still({ width, children }: { width: number; children: React.ReactNode }) {
  return <View style={{ width, height: '100%', overflow: 'hidden' }}>{children}</View>;
}

const D = '#14503A';
const G = color.greenDeep;
const N = color.dark;
const L = color.green;
const B = color.greenLight;
const WEEKS = [D, G, N, G, L, G, L, G, L, L, G, L, B, L, G, L, L, G, L, B, L, B, L, L, L];

/** A month of squares, with today just turned green. */
function Squares() {
  return (
    <Art viewBox="0 0 300 300">
      <Rect width={300} height={300} fill="#2B3250" />
      {WEEKS.map((fill, i) => (
        <Rect
          key={i}
          x={27 + 51 * (i % 5)}
          y={27 + 51 * Math.floor(i / 5)}
          width={42}
          height={42}
          rx={9}
          fill={fill}
          stroke={i === 24 ? color.white : undefined}
          strokeWidth={i === 24 ? 5 : 0}
        />
      ))}
    </Art>
  );
}

const styles = StyleSheet.create({
  film: {
    marginTop: 28,
    marginBottom: 30,
    marginHorizontal: -40,
    backgroundColor: color.ink,
    transform: [{ rotate: '-3deg' }],
  },
  roll: { position: 'absolute', flexDirection: 'row', gap: GAP },
  ring: { position: 'absolute', left: '5%', top: '5%', width: '90%', height: '90%' },
  stamp: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 66,
    height: 66,
    borderRadius: 14,
    borderWidth: 6,
    borderColor: color.white,
    backgroundColor: color.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', marginLeft: -12, marginBottom: 4 },
  dot: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  square: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: color.ink },
});
