import type { CameraView } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useAuth } from '@/lib/auth-context';
import { sendProof } from '@/lib/proofs';
import { useToday, type Habit } from '@/lib/today';

export type Phase = 'live' | 'check' | 'approved' | 'rejected' | 'waiting' | 'unsent';

interface Shot {
  phase: Phase;
  title: string;
  text: string;
  /** The button beside the message, if it has one. */
  button?: string;
  /** The photo just taken, held still while it's looked at. */
  uri?: string;
}

const LIVE: Shot = { phase: 'live', title: '', text: '' };
/** The pencil takes at least this long, so the moment never flashes past. */
const DRAW_MS = 1750;
const SAY_MS = 1150;
/** How far round the pencil goes before there's an answer. */
const HALF = 0.55;
const SMOOTH = Easing.bezier(0.45, 0, 0.55, 1);

const buzz = (kind: 'snap' | 'yes' | 'no') => {
  if (Platform.OS === 'web') return;
  const go =
    kind === 'snap'
      ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      : Haptics.notificationAsync(
          kind === 'yes'
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning,
        );
  go.catch(() => {});
};
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Takes the photo, draws the pencil round it while the AI looks, and says what it
 * thought. `onApproved` runs when the photo is ready to go to today's square.
 */
export function useShot(habit: Habit | undefined, onApproved: (habit: Habit, uri: string) => void) {
  const { user } = useAuth();
  const { data, refresh, markStatus } = useToday();
  const still = useReducedMotion();
  const camera = useRef<CameraView>(null);
  const [shot, setShot] = useState<Shot>(LIVE);
  const drawn = useSharedValue(0);
  const flash = useSharedValue(0);
  // Goes up whenever a photo is dropped, so a late answer can't change the screen.
  const turn = useRef(0);
  const taken = useRef<{ habit: Habit; uri: string; base64: string } | null>(null);
  // The streak when the answer arrives, not when the photo was taken.
  const now = useRef(data);
  useEffect(() => {
    now.current = data;
  }, [data]);

  const tell = useCallback((next: Shot) => {
    setShot(next);
    // Android reads the message out by itself: it's a live region.
    if (next.title && Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(`${next.title} ${next.text}`);
    }
  }, []);

  const reset = useCallback(() => {
    turn.current++;
    taken.current = null;
    cancelAnimation(drawn);
    drawn.set(0);
    setShot(LIVE);
  }, [drawn]);
  useEffect(() => () => void turn.current++, []);

  async function send() {
    const photo = taken.current;
    if (!photo || !user) return;
    const mine = ++turn.current;
    const started = Date.now();
    const { uri } = photo;
    tell({ phase: 'check', title: 'Checking your photo', text: 'One second.', button: 'Retake', uri });

    // Quick to halfway, then slower and slower until the answer comes.
    drawn.set(0);
    drawn.set(
      withDelay(
        250,
        withSequence(
          withTiming(HALF, { duration: still ? 0 : 1000, easing: SMOOTH }),
          withTiming(0.93, { duration: still ? 0 : 14000, easing: Easing.out(Easing.cubic) }),
        ),
      ),
    );
    const slow = setTimeout(() => {
      if (mine === turn.current) setShot((s) => ({ ...s, text: 'Still looking.' }));
    }, 7000);

    let verdict;
    try {
      verdict = await sendProof(user.id, photo.habit, photo.base64);
    } catch (err) {
      console.warn('The photo wasn’t sent:', err);
    } finally {
      clearTimeout(slow);
    }
    if (mine !== turn.current) {
      // They moved on, but the photo still arrived. Show whatever came of it.
      if (verdict) refresh();
      return;
    }

    if (!verdict) {
      cancelAnimation(drawn);
      drawn.set(0);
      buzz('no');
      tell({
        phase: 'unsent',
        title: 'That didn’t send.',
        text: 'Your photo is still here. Check your connection.',
        button: 'Send again',
        uri,
      });
      return;
    }

    const good = verdict.status === 'approved' || verdict.status === 'already';
    const left = still ? 0 : Math.max(0, DRAW_MS - (Date.now() - started));
    if (good)
      drawn.set(
        withTiming(1, { duration: still ? 0 : Math.max(350, left), easing: Easing.out(Easing.quad) }),
      );
    await wait(good && !still ? Math.max(350, left) : Math.max(0, left - 500));
    if (mine !== turn.current) return refresh();

    if (verdict.status === 'rejected') {
      cancelAnimation(drawn);
      drawn.set(0);
      buzz('no');
      markStatus(photo.habit.poolId, 'retake');
      tell({
        phase: 'rejected',
        title: verdict.saw ? `That’s ${verdict.saw}.` : 'That’s not it.',
        text: `It doesn’t match ${photo.habit.name}. You’ve got until midnight.`,
        button: 'Try again',
        uri,
      });
      return;
    }
    if (verdict.status === 'waiting') {
      cancelAnimation(drawn);
      buzz('no');
      markStatus(photo.habit.poolId, 'waiting');
      tell({
        phase: 'waiting',
        title: verdict.checked ? 'Not sure on this one' : 'We couldn’t check it',
        text: verdict.decider
          ? `${verdict.decider} will look and decide.`
          : 'Add a friend and they can decide.',
        button: 'OK',
        uri,
      });
      return;
    }

    buzz('yes');
    const today = now.current;
    const first = !today?.counts[today.day];
    tell({
      phase: 'approved',
      title: verdict.status === 'approved' && verdict.saw ? `That’s ${verdict.saw}.` : 'That counts.',
      text: first ? `Day ${(today?.streak ?? 0) + 1} is yours.` : 'Today just got brighter.',
      uri,
    });
    await wait(still ? 900 : SAY_MS);
    if (mine !== turn.current) return refresh();
    onApproved(photo.habit, uri);
  }

  async function snap() {
    if (shot.phase !== 'live' || !habit) return;
    if (habit.status === 'approved') {
      tell({
        phase: 'approved',
        title: 'You’ve done this one.',
        text: 'Come back tomorrow for the next.',
        button: 'OK',
      });
      return;
    }
    if (!camera.current) return;
    const mine = ++turn.current;
    buzz('snap');
    if (!still) flash.set(withSequence(withTiming(1, { duration: 50 }), withTiming(0, { duration: 370 })));
    tell({ phase: 'check', title: 'Checking your photo', text: 'One second.', button: 'Retake' });
    try {
      const picture = await camera.current.takePictureAsync({ quality: 0.4, base64: true, exif: false });
      if (mine !== turn.current) return;
      if (!picture?.base64) throw new Error('No picture');
      taken.current = { habit, uri: picture.uri, base64: picture.base64.replace(/^data:[^,]+,/, '') };
      await send();
    } catch (err) {
      if (mine !== turn.current) return;
      console.warn('The camera didn’t take a photo:', err);
      tell({
        phase: 'rejected',
        title: 'No photo yet.',
        text: 'The camera didn’t catch that one.',
        button: 'Try again',
      });
    }
  }

  /** The button beside the message. */
  const answer = () => (shot.phase === 'unsent' ? send() : reset());

  return { camera, shot, drawn, flash, snap, reset, answer };
}
