import { router } from 'expo-router';
import { useEffect, type RefObject } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Path } from 'react-native-svg';
import { Art } from '@/components/kit/art';
import { Avatar } from '@/components/kit/avatar';
import { Button, Icon } from '@/components/kit/buttons';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useCoach } from '@/hooks/use-coach';
import { useAuth } from '@/lib/auth-context';
import { dayName, monthOf } from '@/lib/days';
import { habitArt } from '@/lib/habits';
import { PHOTOS_A_DAY } from '@/lib/proofs';
import { useToday, type Habit, type HabitStatus } from '@/lib/today';
import type { Box } from './camera-panel';
import { CameraIcon } from './nav-bar';

const PAD = 20;
const GAP = 7;
const CELL = 44;
const DASH = '#8DB4CF';
const PALS_SHOWN = 4;

/** Where today's square is on this screen, once it's scrolled to the top. */
export function todayBox(width: number, gridTop: number, today: string): Box {
  const index = monthOf(today).indexOf(today);
  const cell = (width - PAD * 2 - GAP * 6) / 7;
  return {
    x: PAD + (index % 7) * (cell + GAP),
    y: gridTop + Math.floor(index / 7) * (CELL + GAP),
    width: cell,
    height: CELL,
  };
}

interface Props {
  width: number;
  height: number;
  scroll: RefObject<ScrollView | null>;
  /** Goes up each time a photo lands on today's square. */
  landed: number;
  onGridTop: (y: number) => void;
  onCamera: (poolId?: string) => void;
  onFriends: () => void;
}

export function StreakPanel({ width, height, scroll, landed, onGridTop, onCamera, onFriends }: Props) {
  const { data, failed, refresh } = useToday();
  const { plainTop } = useFrame();
  const still = useReducedMotion();
  const square = useSharedValue(1);
  const count = useSharedValue(1);

  useEffect(() => {
    if (!landed || still) return;
    const pop = (to: number) =>
      withSequence(
        withTiming(to, { duration: 230, easing: Easing.bezier(0.3, 0, 0.2, 1) }),
        withTiming(1, { duration: 230, easing: Easing.bezier(0.3, 0, 0.2, 1) }),
      );
    square.set(pop(1.45));
    count.set(pop(1.1));
  }, [landed, still, square, count]);
  const squarePop = useAnimatedStyle(() => ({ transform: [{ scale: square.get() }] }));
  const countPop = useAnimatedStyle(() => ({ transform: [{ scale: count.get() }] }));

  if (!data) {
    return (
      <View style={[styles.panel, { width, height, justifyContent: 'center', padding: PAD, gap: 18 }]}>
        {failed ? (
          <>
            <Body size={18} style={{ textAlign: 'center' }}>
              We can’t load your streak. Check your connection and try again.
            </Body>
            <Button main label="Try again" onPress={refresh} />
          </>
        ) : (
          <ActivityIndicator color={color.ink} accessibilityLabel="Loading your streak" />
        )}
      </View>
    );
  }

  const { day, counts, firstDay, habits, streak, proven } = data;
  const pals = data.friends?.slice(0, PALS_SHOWN) ?? [];
  const cell = (width - PAD * 2 - GAP * 6) / 7;
  const lit = counts[day] ?? 0;

  return (
    <ScrollView
      ref={scroll}
      showsVerticalScrollIndicator={false}
      style={[styles.panel, { width, height }]}
      contentContainerStyle={{ paddingTop: plainTop - 8, paddingHorizontal: PAD, paddingBottom: 70 }}
    >
      <View style={[styles.pals, pals.length >= PALS_SHOWN && { justifyContent: 'space-between', gap: 0 }]}>
        {pals.map((pal) => (
          <Pressable
            key={pal.id}
            accessibilityRole="button"
            accessibilityLabel={`${pal.name}, ${pal.posted ? 'posted today' : 'no photo yet'}`}
            onPress={onFriends}
            style={styles.pal}
          >
            <View style={[styles.face, pal.posted && { borderStyle: 'solid', borderColor: color.greenDeep }]}>
              <Avatar name={pal.name} uri={pal.avatar} size={44} />
            </View>
            <Body size={14} weight="semi" numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {pal.name.split(' ')[0]}
            </Body>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add friends"
          onPress={() => router.push('/add-friends')}
          style={styles.pal}
        >
          <View style={[styles.face, { borderStyle: 'solid', borderColor: color.ink }]}>
            <Icon color={color.ink}>
              <Path d="M14 6v16M6 14h16" />
            </Icon>
          </View>
          <Body size={14} weight="semi" maxFontSizeMultiplier={1.2}>
            Add
          </Body>
        </Pressable>
      </View>

      <View style={styles.big} accessible accessibilityLabel={`${streak} day streak, ${proven} days proven`}>
        <Animated.View style={countPop}>
          <Title size={128} leading={1} heading={false} maxFontSizeMultiplier={1} style={styles.count}>
            {streak}
          </Title>
        </Animated.View>
        <View>
          <Title size={28} leading={0.98} heading={false} style={{ marginBottom: 7 }}>
            day streak
          </Title>
          <Body tint={color.sub}>{proven === 1 ? '1 day' : `${proven} days`} proven</Body>
        </View>
      </View>

      <View
        style={styles.week}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {[...'MTWTFSS'].map((letter, i) => (
          <Body
            key={i}
            size={14}
            weight="semi"
            tint={color.sub}
            maxFontSizeMultiplier={1.2}
            style={{ width: cell, textAlign: 'center' }}
          >
            {letter}
          </Body>
        ))}
      </View>
      <View style={styles.month} onLayout={(e) => onGridTop(e.nativeEvent.layout.y)}>
        {monthOf(day).map((date) => {
          const size = { width: cell, height: CELL };
          if (date === day) {
            return (
              <Animated.View key={date} style={[size, { zIndex: 1 }, squarePop]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={lit ? 'Today, photo approved' : 'Today. Take a photo'}
                  onPress={() =>
                    lit ? router.push({ pathname: '/day/[date]', params: { date } }) : onCamera()
                  }
                  style={[
                    styles.square,
                    styles.today,
                    lit > 0 && {
                      borderColor: color.white,
                      backgroundColor: lit > 1 ? color.greenLight : color.green,
                    },
                  ]}
                >
                  {!lit && <CameraIcon tint={color.ink} />}
                </Pressable>
              </Animated.View>
            );
          }
          const shots = counts[date] ?? 0;
          if (date > day || (date < firstDay && !shots))
            return <View key={date} style={[size, styles.square, styles.blank]} />;
          return (
            <Pressable
              key={date}
              accessibilityRole="button"
              accessibilityLabel={`${dayName(date)}, ${shots ? 'photo approved' : 'no photo'}`}
              onPress={() => router.push({ pathname: '/day/[date]', params: { date } })}
              style={({ pressed }) => [
                size,
                styles.square,
                { backgroundColor: shots > 1 ? color.greenLight : shots ? color.green : color.dark },
                pressed && { transform: [{ scale: 0.92 }] },
              ]}
            />
          );
        })}
      </View>

      <Coach done={lit > 0} streak={streak} />

      <Title size={28} leading={1} style={{ marginTop: 26, marginBottom: 6 }}>
        Today
      </Title>
      {habits.length === 0 && (
        <Body tint={color.sub}>You haven’t joined a habit yet. Pick one under Pools.</Body>
      )}
      {habits.map((habit, i) => (
        <Pressable
          key={habit.poolId}
          accessibilityRole="button"
          accessibilityLabel={`${habit.name}. ${says(habit)}`}
          onPress={() => onCamera(habit.poolId)}
          style={[styles.row, i < habits.length - 1 && { borderBottomWidth: 1 }]}
        >
          <View style={{ width: 48, height: 48, overflow: 'hidden' }}>
            <Art square>{habitArt(habit)}</Art>
          </View>
          <View style={{ flex: 1 }}>
            <Body size={17} weight="bold">
              {habit.name}
            </Body>
            <Body size={15} tint={color.sub}>
              {says(habit)}
            </Body>
          </View>
          <View
            style={[
              styles.mark,
              habit.status === 'approved' && { borderWidth: 0, backgroundColor: color.green },
              habit.status === 'waiting' && { borderWidth: 0, backgroundColor: color.amber },
            ]}
          />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const SAYS: Record<HabitStatus, string> = {
  todo: 'Needs a photo',
  approved: 'Approved',
  waiting: 'Waiting for a friend',
  retake: 'Needs a new photo',
};

const says = ({ status, sent }: Habit) =>
  status === 'retake' && sent >= PHOTOS_A_DAY ? 'No tries left today' : SAYS[status];

function Coach({ done, streak }: { done: boolean; streak: number }) {
  const { profile } = useAuth();
  const { line, speaking, toggle } = useCoach(
    profile?.coach_persona ?? 'hype_beast',
    done ? 'done' : 'todo',
    streak,
  );
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (speaking && !still) {
      scale.set(withRepeat(withTiming(1.12, { duration: 500, easing: Easing.inOut(Easing.ease) }), -1, true));
    } else {
      cancelAnimation(scale);
      scale.set(1);
    }
  }, [speaking, still, scale]);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <View style={styles.coach}>
      <Body size={18} weight="semi" tint={color.white} style={{ flex: 1 }}>
        “{line}”
      </Body>
      <Animated.View style={pulse}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={speaking ? 'Stop your coach' : 'Hear your coach'}
          onPress={toggle}
          style={styles.hear}
        >
          <Icon color={color.ink}>
            <Path d="M4 11v6h4.5L15 22.5v-17L8.5 11ZM19 10.5c2 2 2 5 0 7M22 7.5c3.7 3.7 3.7 9.3 0 13" />
          </Icon>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: color.sky },
  pals: { flexDirection: 'row', gap: 15, marginBottom: 22 },
  pal: { width: 58, alignItems: 'center', gap: 5 },
  face: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: '#6F93AD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  big: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 18 },
  // The digits fill about three quarters of their line, so trim the rest.
  count: { marginTop: -17, marginBottom: -17 },
  week: { flexDirection: 'row', gap: GAP, marginBottom: 5 },
  month: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginRight: -1 },
  square: { borderRadius: 9 },
  blank: { borderWidth: 2, borderStyle: 'dashed', borderColor: DASH },
  today: {
    flex: 1,
    borderWidth: 3,
    borderColor: color.ink,
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coach: {
    marginTop: 18,
    padding: 14,
    paddingLeft: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: color.ink,
  },
  hear: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.amber,
  },
  row: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomColor: '#A9CDE6' },
  mark: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: color.sub,
  },
});
