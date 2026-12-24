import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import { Image } from 'expo-image';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { Path } from 'react-native-svg';
import { Art } from '@/components/kit/art';
import { Button, Icon } from '@/components/kit/buttons';
import { Pencil, PencilMark } from '@/components/kit/pencil';
import { SideSprockets } from '@/components/kit/sprockets';
import { Body, Title } from '@/components/kit/text';
import { color } from '@/constants/design';
import { shortDay, streakDay } from '@/lib/days';
import { habitArt } from '@/lib/habits';
import { useToday, type Habit } from '@/lib/today';
import type { useShot } from './use-shot';

const SIDE = 34;
/** Room under the film for the habit buttons and the camera button. */
const FOOT = 112;
const PAST_HEIGHT = 238;
const CAPTION = 41;
const TAIL = 6;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where the live frame sits when the film is wound to the end. */
export function liveBox(width: number, height: number): Box {
  const reel = height - FOOT;
  const frame = width - SIDE * 2;
  const tall = Math.round(Math.min(frame * 1.6, Math.max(260, reel - 178)));
  return { x: SIDE, y: reel - TAIL - CAPTION - tall, width: frame, height: tall };
}

interface Props {
  width: number;
  height: number;
  /** The camera only runs while this tab is on screen. */
  active: boolean;
  habit: Habit | undefined;
  onHabit: (poolId: string) => void;
  onPools: () => void;
  shot: ReturnType<typeof useShot>;
}

export function CameraPanel({ width, height, active, habit, onHabit, onPools, shot: control }: Props) {
  const { data, failed, refresh } = useToday();
  const { shot, camera, drawn, flash, answer } = control;
  const [facing, setFacing] = useState<CameraType>('back');
  const [light, setLight] = useState(false);
  const reel = useRef<ScrollView>(null);
  const live = shot.phase === 'live';
  const box = liveBox(width, height);

  // The live frame is always the last one, so wind the film to the end.
  const wind = () => reel.current?.scrollToEnd({ animated: false });
  useEffect(() => {
    if (!live) reel.current?.scrollToEnd({ animated: false });
  }, [live]);

  const past = data?.past ?? [];
  const today = data?.counts[data.day];
  // A habit that's done shows its photo, circled, until another is picked.
  const finished = !shot.uri && habit?.status === 'approved' ? habit.photo : undefined;
  const number = finished && data ? data.streak : null;

  return (
    <View style={{ width, height, backgroundColor: color.ink }}>
      <ScrollView
        ref={reel}
        style={{ height: height - FOOT, flexGrow: 0 }}
        showsVerticalScrollIndicator={false}
        scrollEnabled={live}
        onContentSizeChange={wind}
        onLayout={wind}
        contentContainerStyle={{ minHeight: height - FOOT, justifyContent: 'flex-end' }}
      >
        <View style={{ paddingHorizontal: SIDE, paddingBottom: TAIL }}>
          <SideSprockets
            height={Math.max(1, past.length) * (PAST_HEIGHT + CAPTION) + box.height + CAPTION + TAIL}
          />
          {past.length === 0 && <Frame height={PAST_HEIGHT} label="Start" />}
          {past.map((photo) => {
            const day = data && streakDay(photo.day, data.day, data.streak, !!today);
            const label = day ? `Day ${day}` : shortDay(photo.day);
            return (
              <Frame key={photo.day} height={PAST_HEIGHT} label={label} name={photo.habit}>
                <Image
                  source={photo.photo}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessibilityLabel={`Your photo for ${photo.habit}, ${label}`}
                />
              </Frame>
            );
          })}

          <Frame height={box.height} label={number ? `Day ${number}` : 'Today'} name={habit?.name}>
            <Finder
              active={active && !shot.uri && !finished && !!habit}
              camera={camera}
              facing={facing}
              light={light}
              onLight={() => setLight(!light)}
              onFlip={() => setFacing(facing === 'back' ? 'front' : 'back')}
              controls={live && !finished}
              hint={habit?.hint}
              empty={
                !habit && (
                  <Notice
                    text={
                      failed ? 'We can’t load your habits.' : data ? 'Pick a habit to take a photo for.' : ''
                    }
                    label={failed ? 'Try again' : data ? 'See the pools' : undefined}
                    onPress={failed ? refresh : onPools}
                  />
                )
              }
            />
            {(shot.uri || finished) && (
              <Image
                source={finished ?? { uri: shot.uri }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessibilityLabel={`Today’s photo for ${habit?.name}`}
              />
            )}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: box.width * 0.081,
                top: box.height * 0.187,
                width: box.width * 0.839,
                height: box.width * 0.839,
              }}
            >
              {finished ? <PencilMark /> : <Pencil drawn={drawn} />}
            </View>
            <Flash value={flash} />
          </Frame>
        </View>
      </ScrollView>

      {live && !!data?.habits.length && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chips}
          contentContainerStyle={styles.chipRow}
          accessibilityRole="radiogroup"
          accessibilityLabel="Which habit is this photo for?"
        >
          {data.habits.map((h) => (
            <Pressable
              key={h.poolId}
              accessibilityRole="radio"
              aria-checked={h.poolId === habit?.poolId}
              accessibilityLabel={h.status === 'approved' ? `${h.name}, done today` : h.name}
              hitSlop={6}
              onPress={() => onHabit(h.poolId)}
              style={[styles.chip, h.poolId === habit?.poolId && styles.chipOn]}
            >
              <View style={styles.chipArt}>
                <Art square>{habitArt(h)}</Art>
              </View>
              {h.status === 'approved' && <View style={styles.done} />}
            </Pressable>
          ))}
        </ScrollView>
      )}

      {!live && (
        <View
          accessibilityLiveRegion="polite"
          aria-live="polite"
          style={[
            styles.say,
            shot.phase === 'approved' && { backgroundColor: color.greenDeep },
            shot.phase === 'rejected' && { backgroundColor: color.redDeep },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Title size={32} leading={1} tint={color.white} heading={false}>
              {shot.title}
            </Title>
            <Body tint={color.white} style={{ marginTop: 5 }}>
              {shot.text}
            </Body>
          </View>
          {shot.button && (
            <Pressable accessibilityRole="button" onPress={answer} style={styles.answer}>
              <Body weight="bold" tint={color.white}>
                {shot.button}
              </Body>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

function Frame({
  height,
  label,
  name,
  children,
}: {
  height: number;
  label: string;
  name?: string;
  children?: React.ReactNode;
}) {
  return (
    <View>
      <View style={{ height, overflow: 'hidden', backgroundColor: color.dark }}>{children}</View>
      <View style={styles.caption}>
        <Body size={15} weight="bold" tint={color.amber} maxFontSizeMultiplier={1.1}>
          {label}
        </Body>
        <Body
          size={15}
          tint={color.amber}
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          style={{ flexShrink: 1 }}
        >
          {name}
        </Body>
      </View>
    </View>
  );
}

interface FinderProps {
  active: boolean;
  camera: RefObject<CameraView | null>;
  facing: CameraType;
  light: boolean;
  onLight: () => void;
  onFlip: () => void;
  controls: boolean;
  hint?: string;
  empty: React.ReactNode;
}

/** The live camera, or what to do when there isn't one. */
function Finder({ active, camera, facing, light, onLight, onFlip, controls, hint, empty }: FinderProps) {
  const [permission, ask] = useCameraPermissions();
  if (empty) return empty;
  if (!permission) return null;
  if (!permission.granted) {
    return (
      <Notice
        text="Your camera is off. You need it once a day to prove it."
        label={permission.canAskAgain ? 'Turn on the camera' : 'Open settings'}
        onPress={() => (permission.canAskAgain ? ask() : Linking.openSettings())}
      />
    );
  }
  return (
    <>
      {active && (
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing={facing}
          flash={light ? 'on' : 'off'}
        />
      )}
      {controls && (
        <>
          <View style={styles.side}>
            <Round label="Flip the camera" onPress={onFlip}>
              <Path d="M5 12a9 9 0 0 1 16-3.5M23 16a9 9 0 0 1-16 3.5M21.5 3.5v5h-5M6.5 24.5v-5h5" />
            </Round>
            <Round label="Flash" on={light} onPress={onLight}>
              <Path d="M15.5 3L6 16h7l-1.5 9L22 12h-7Z" />
            </Round>
          </View>
          {!!hint && (
            <View style={styles.hint} pointerEvents="none">
              <Body size={15} tint={color.white} numberOfLines={2} style={styles.hintText}>
                {hint}
              </Body>
            </View>
          )}
        </>
      )}
    </>
  );
}

function Round({
  label,
  on,
  onPress,
  children,
}: {
  label: string;
  on?: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={on === undefined ? 'button' : 'switch'}
      aria-checked={on}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.round, on && { backgroundColor: color.amber }]}
    >
      <Icon color={on ? color.ink : color.white}>{children}</Icon>
    </Pressable>
  );
}

function Notice({ text, label, onPress }: { text: string; label?: string; onPress: () => void }) {
  return (
    <View style={styles.notice}>
      <Body size={18} weight="semi" tint={color.white} style={{ textAlign: 'center' }}>
        {text}
      </Body>
      {label && <Button main label={label} onPress={onPress} />}
    </View>
  );
}

function Flash({ value }: { value: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: value.get() }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: color.white }, style]}
    />
  );
}

const styles = StyleSheet.create({
  caption: {
    height: CAPTION,
    paddingTop: 7,
    paddingHorizontal: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  chips: { position: 'absolute', left: 0, right: 0, bottom: 44, height: 68 },
  chipRow: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  chip: {
    width: 60,
    height: 60,
    margin: -6,
    padding: 3,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: 'transparent',
  },
  chipOn: { borderColor: color.white },
  chipArt: { width: 48, height: 48, borderRadius: 24, overflow: 'hidden' },
  done: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: color.white,
    backgroundColor: color.green,
  },
  say: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: FOOT,
    paddingTop: 14,
    paddingHorizontal: 20,
    paddingBottom: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: color.ink,
  },
  answer: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  side: { position: 'absolute', right: 10, top: 10, gap: 10 },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.ink,
  },
  hint: { position: 'absolute', left: 12, right: 12, bottom: 12, alignItems: 'center' },
  hintText: { backgroundColor: color.ink, paddingVertical: 7, paddingHorizontal: 12, textAlign: 'center' },
  notice: { flex: 1, padding: 24, gap: 18, justifyContent: 'center' },
});
