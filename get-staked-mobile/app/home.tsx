import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { CameraPanel, liveBox, type Box } from '@/components/home/camera-panel';
import { FlyingPhoto } from '@/components/home/flying-photo';
import { FriendsPanel } from '@/components/home/friends-panel';
import { NavBar, TABS, type Tab } from '@/components/home/nav-bar';
import { PoolsPanel } from '@/components/home/pools-panel';
import { StreakPanel, todayBox } from '@/components/home/streak-panel';
import { useShot } from '@/components/home/use-shot';
import { YouPanel } from '@/components/home/you-panel';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { lapsedYesterday, useToday, type Habit } from '@/lib/today';

const SLIDE = { duration: 380, easing: Easing.bezier(0.2, 0.8, 0.2, 1) };
const SWIPE = 70;
const LAPSE_SEEN = 'lapse-seen';

/** The five tabs. The camera is in the middle, and you can swipe between them all. */
export default function Home() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ tab?: Tab; habit?: string; made?: string }>();
  const { width, height, navHeight } = useFrame();
  const { data, refresh, markApproved } = useToday();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const tall = height - navHeight;

  const [tab, setTab] = useState<Tab>('camera');
  const [seen, setSeen] = useState<Tab[]>(['camera', 'streak']);
  const at = useSharedValue(TABS.indexOf('camera'));
  const drag = useSharedValue(0);

  const [picked, setPicked] = useState<string | null>(null);
  const [made, setMade] = useState<string>();
  const habits = data?.habits ?? [];
  // Whatever was picked, or else the first habit that still needs a photo.
  const habit =
    habits.find((h) => h.poolId === picked) ??
    habits.find((h) => h.status !== 'approved' && h.status !== 'waiting') ??
    habits[0];

  const [flight, setFlight] = useState<{ habit: Habit; uri: string; from: Box; to: Box } | null>(null);
  const [landed, setLanded] = useState(0);
  const gridTop = useRef(0);
  const streakScroll = useRef<ScrollView>(null);

  const show = useCallback(
    (next: Tab, now = false) => {
      setTab(next);
      setSeen((tabs) => (tabs.includes(next) ? tabs : [...tabs, next]));
      const index = TABS.indexOf(next);
      at.set(now || still ? index : withTiming(index, SLIDE));
      drag.set(now || still ? 0 : withTiming(0, SLIDE));
    },
    [at, drag, still],
  );

  const land = (done: Habit, uri: string) => {
    setFlight(null);
    setPicked(done.poolId);
    markApproved(done.poolId, { uri });
    setLanded((n) => n + 1);
    shot.reset();
  };

  const shot = useShot(habit, (done, uri) => {
    streakScroll.current?.scrollTo({ y: 0, animated: false });
    show('streak', true);
    if (still || !data) return land(done, uri);
    setFlight({
      habit: done,
      uri,
      from: liveBox(width, tall),
      to: todayBox(width, gridTop.current, data.day),
    });
  });
  const live = shot.shot.phase === 'live';

  const snap = () => {
    // Stay on this habit, whatever the answer does to the list.
    if (habit) setPicked(habit.poolId);
    shot.snap();
  };

  const go = (next: Tab) => {
    if (flight) return;
    if (!live) shot.reset();
    show(next);
    if (next !== tab) refresh();
  };

  // Other screens can ask for a tab, with a habit picked or a new pool to mention.
  useEffect(() => {
    if (params.tab && TABS.includes(params.tab)) {
      show(params.tab, true);
      if (params.habit) setPicked(params.habit);
      if (params.made) setMade(params.made);
      router.setParams({ tab: undefined, habit: undefined, made: undefined });
    }
  }, [params.tab, params.habit, params.made, show]);

  // A streak that ended yesterday gets said once, gently.
  useFocusEffect(
    useCallback(() => {
      if (!data || !lapsedYesterday(data)) return;
      let here = true;
      const key = `${LAPSE_SEEN}:${user?.id}`;
      const last = Object.keys(data.counts).sort().at(-1) ?? '';
      AsyncStorage.getItem(key).then((seenFor) => {
        if (!here || seenFor === last) return;
        AsyncStorage.setItem(key, last);
        router.push('/missed');
      });
      return () => {
        here = false;
      };
    }, [data, user?.id]),
  );

  const swipeTo = (by: number) => {
    const next = TABS[TABS.indexOf(tab) + by];
    if (next) go(next);
    else drag.set(withTiming(0, SLIDE));
  };
  // Mount the neighbours as a swipe starts, so there's something to see.
  const peek = () =>
    setSeen((tabs) => [
      ...new Set([...tabs, ...TABS.filter((_, i) => Math.abs(i - TABS.indexOf(tab)) === 1)]),
    ]);
  const swipe = Gesture.Pan()
    .enabled(live && !flight)
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onStart(() => {
      scheduleOnRN(peek);
    })
    .onUpdate((e) => {
      drag.set(e.translationX);
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > SWIPE) scheduleOnRN(swipeTo, e.translationX < 0 ? 1 : -1);
      else drag.set(withTiming(0, SLIDE));
    });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -at.get() * width + drag.get() }] }));

  if (!user) return <Redirect href="/" />;

  const panels: Record<Tab, React.ReactNode> = {
    friends: <FriendsPanel width={width} height={tall} active={focused && tab === 'friends'} />,
    pools: <PoolsPanel width={width} height={tall} active={focused && tab === 'pools'} made={made} />,
    camera: (
      <CameraPanel
        width={width}
        height={tall}
        active={focused && tab === 'camera'}
        habit={habit}
        onHabit={setPicked}
        onPools={() => go('pools')}
        shot={shot}
      />
    ),
    streak: (
      <StreakPanel
        width={width}
        height={tall}
        scroll={streakScroll}
        landed={landed}
        onGridTop={(y) => {
          gridTop.current = y;
        }}
        onCamera={(poolId) => {
          if (poolId) setPicked(poolId);
          go('camera');
        }}
        onFriends={() => go('friends')}
      />
    ),
    you: <YouPanel width={width} height={tall} active={focused && tab === 'you'} />,
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.ink }}>
      {focused && <StatusBar style={tab === 'camera' ? 'light' : 'dark'} />}
      <GestureDetector gesture={swipe}>
        <View style={{ height: tall, overflow: 'hidden' }}>
          <Animated.View style={[styles.row, slide]}>
            {TABS.map((name) => (
              <View
                key={name}
                style={{ width, height: tall }}
                aria-hidden={name !== tab}
                accessibilityElementsHidden={name !== tab}
                importantForAccessibility={name === tab ? 'auto' : 'no-hide-descendants'}
              >
                {seen.includes(name) && panels[name]}
              </View>
            ))}
          </Animated.View>
        </View>
      </GestureDetector>
      <NavBar
        tab={tab}
        height={navHeight}
        showButton={live || (tab !== 'camera' && !flight)}
        onTab={go}
        onMiddle={() => (tab === 'camera' ? snap() : go('camera'))}
      />
      {flight && (
        <FlyingPhoto
          uri={flight.uri}
          from={flight.from}
          to={flight.to}
          onLand={() => land(flight.habit, flight.uri)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flex: 1, flexDirection: 'row' } });
