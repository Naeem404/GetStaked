import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { BackButton, Button } from '@/components/kit/buttons';
import { PencilMark } from '@/components/kit/pencil';
import { SideSprockets } from '@/components/kit/sprockets';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { dayTitle, streakDay } from '@/lib/days';
import { openPhotos, type PhotoSource } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import { useToday } from '@/lib/today';

const SUB = '#C9D1E6';
const FRAME = 330;

interface Shot {
  id: string;
  habit: string;
  byFriend: boolean;
  photo?: PhotoSource;
}

/** One square from the calendar, opened. */
export default function PastDay() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { user } = useAuth();
  const { data } = useToday();
  const { backTop, contentTop, bottom } = useFrame();
  const [shots, setShots] = useState<Shot[] | null>(null);
  const [failed, setFailed] = useState(false);
  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) return;
    setFailed(false);
    const { data: rows, error } = await supabase
      .from('proofs')
      .select('id, image_url, ai_reasoning, pools (name)')
      .eq('user_id', userId)
      .eq('proof_date', date)
      .eq('status', 'approved')
      .order('created_at', { ascending: true });
    if (error) return setFailed(true);
    const photos = await openPhotos(rows.map((row) => row.image_url));
    setShots(
      rows.map((row) => ({
        id: row.id,
        habit: row.pools?.name ?? '',
        byFriend: row.ai_reasoning === 'Approved by a friend',
        photo: photos[row.image_url],
      })),
    );
  }, [userId, date]);
  useEffect(() => {
    load();
  }, [load]);

  const today = data?.day ?? date;
  const waiting = data?.waitingDays.includes(date);
  const litLater = data && Object.keys(data.counts).some((day) => day > date);
  const number = data && streakDay(date, today, data.streak, !!data.counts[today]);
  const byFriend = shots?.filter((shot) => shot.byFriend).length ?? 0;
  const lead = !shots
    ? ''
    : shots.length
      ? byFriend === 0
        ? 'Approved by AI'
        : byFriend === shots.length
          ? 'Approved by a friend'
          : 'Approved by AI and a friend'
      : waiting
        ? 'A friend hasn’t decided on your photo yet.'
        : litLater
          ? 'This square stayed dark, and a new streak started after it.'
          : 'This square stayed dark.';

  return (
    <ScrollView
      style={{ backgroundColor: color.ink }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: contentTop,
        paddingBottom: bottom,
      }}
    >
      <StatusBar style="light" />
      <BackButton top={backTop} light />
      <Title size={50} tint={color.white}>
        {dayTitle(date, today)}
      </Title>
      <Body size={17} tint={SUB} style={{ marginTop: 8, marginBottom: 18 }}>
        {failed ? 'We can’t load this day. Check your connection and try again.' : lead}
      </Body>
      {failed && <Button main label="Try again" onPress={load} />}
      {!shots && !failed && (
        <ActivityIndicator color={color.white} accessibilityLabel="Loading" style={{ marginTop: 40 }} />
      )}
      {shots && (
        <View style={styles.film}>
          <SideSprockets height={Math.max(1, shots.length) * (FRAME + 41) + 18} />
          {shots.length === 0 && (
            <View style={[styles.frame, styles.none]}>
              <Title size={34} leading={1} tint={SUB} heading={false}>
                No photo
              </Title>
            </View>
          )}
          {shots.map((shot) => (
            <View key={shot.id}>
              <View style={styles.frame}>
                <Image
                  source={shot.photo}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessibilityLabel={`Your photo for ${shot.habit}`}
                />
                <View style={styles.ring} pointerEvents="none">
                  <PencilMark />
                </View>
              </View>
              <View style={styles.caption}>
                <Body weight="bold" tint={color.amber}>
                  {number ? `Day ${number}` : ''}
                </Body>
                <Body tint={color.amber} style={{ flexShrink: 1 }}>
                  {shot.habit}
                </Body>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  film: { marginTop: 10, marginHorizontal: -20, paddingTop: 18, paddingHorizontal: 34, overflow: 'hidden' },
  frame: { height: FRAME, overflow: 'hidden', backgroundColor: color.dark },
  none: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', left: '5%', top: '5%', width: '90%', height: '90%' },
  caption: { height: 41, paddingTop: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
});
