import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { BackButton, Button, Done } from '@/components/kit/buttons';
import { LoadingOr } from '@/components/kit/loading-or';
import { Section } from '@/components/kit/page';
import { PersonRow } from '@/components/kit/person-row';
import { SwitchRow } from '@/components/kit/switch-row';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { dayKey, dayName, daysBetween } from '@/lib/days';
import { habitArt, habitHint, habitLine } from '@/lib/habits';
import {
  acceptInvite,
  isOver,
  joiningClosed,
  notStarted,
  joinPool,
  joinProblem,
  loadPool,
  poolDays,
  setSharePhotos,
  type PoolDetail,
} from '@/lib/pools';
import { useToday } from '@/lib/today';
import { money } from '@/lib/wallet';

const ACROSS = 14;
const GAP = 5;

export default function PoolScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { backTop, contentTop } = useFrame();
  const me = user?.id ?? '';
  const { data, failed, reload } = useLoad(
    useCallback(() => loadPool(id, me).then((pool) => ({ pool })), [id, me]),
  );

  if (data?.pool) return <Loaded detail={data.pool} me={me} reload={reload} />;
  return (
    <View style={{ flex: 1, padding: 20, paddingTop: contentTop, backgroundColor: color.paper }}>
      <StatusBar style="dark" />
      <BackButton top={backTop} />
      {data ? (
        <Body size={17}>You can’t see this pool. It may be private, or it may have ended.</Body>
      ) : (
        <LoadingOr failed={failed} what="this pool" onRetry={reload} />
      )}
    </View>
  );
}

function Loaded({ detail, me, reload }: { detail: PoolDetail; me: string; reload: () => Promise<void> }) {
  const { pool, mine, players, invite, start } = detail;
  const { width, backTop, bottom, lift } = useFrame();
  const { data: today, refresh } = useToday();
  const [joined, setJoined] = useState(!!mine);
  const [joining, setJoining] = useState(false);
  const [share, setShare] = useState(!!mine?.share_photos);
  const [error, setError] = useState('');

  const day = dayKey();
  const number = daysBetween(start, day) + 1;
  const finished = !!mine && number > pool.duration_days;
  const over = isOver(pool);
  const soon = notStarted(pool);
  const shut = joiningClosed(pool);
  const yours = !!pool.first_day && pool.sponsor_id === me;
  const full = !joined && (pool.current_players ?? 0) >= pool.max_players;
  const habit = today?.habits.find((one) => one.poolId === pool.id);
  const settled = habit?.status === 'approved' || habit?.status === 'waiting';

  const changeShare = async (on: boolean) => {
    setShare(on);
    if (!joined) return;
    setError('');
    try {
      await setSharePhotos(pool.id, on);
    } catch {
      setShare(!on);
      setError('We couldn’t save that. Try again.');
    }
  };

  const join = async () => {
    setJoining(true);
    setError('');
    try {
      await (invite ? acceptInvite(invite, me) : joinPool(pool.id, me));
      setJoined(true);
      if (share) await setSharePhotos(pool.id, true).catch(() => setShare(false));
      await Promise.all([refresh(), reload()]);
    } catch (err) {
      setError(joinProblem(err));
    } finally {
      setJoining(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
        <BackButton top={backTop} />
        <View style={{ height: 290 + lift }}>
          <Art>{habitArt(pool)}</Art>
        </View>
        <View style={{ padding: 20 }}>
          <Title size={50}>{pool.name}</Title>
          <Body size={17} tint={color.sub} style={{ marginTop: 8, marginBottom: 18 }}>
            {habitLine(pool)}, {pool.duration_days} days
          </Body>

          {mine && !soon && <Squares detail={detail} today={day} number={number} width={width - 40} />}

          <View style={{ marginTop: mine ? 16 : 0 }}>
            <Fact term="What counts" fact={habitHint(pool)} />
            {soon && <Fact term="Starts" fact={dayName(pool.first_day!)} />}
            {!pool.is_private && (
              <Fact
                term="Reward"
                fact={
                  pool.prize
                    ? `${money(pool.prize, pool.prize_coin)}, paid by the sponsor`
                    : pool.sponsor_id
                      ? 'A fixed amount in SOL, paid by the sponsor'
                      : 'None yet. This pool has no sponsor'
                }
              />
            )}
            <Fact
              term="If you miss a day"
              fact={pool.first_day ? 'You lose no money, but you can’t win the prize' : 'You lose no money'}
            />
          </View>

          {pool.sponsor_id && pool.ask_photos !== false && !yours && (
            <SwitchRow
              title="Let the sponsor use my photos"
              note="Off unless you turn it on"
              value={share}
              onChange={changeShare}
            />
          )}

          {players.length > 0 && (
            <>
              <Section>Who’s ahead</Section>
              {players.map((player, i) => (
                <PersonRow
                  key={player.id}
                  name={player.id === me ? 'You' : player.name}
                  initialOf={player.name}
                  avatar={player.avatar}
                  last={i === players.length - 1}
                >
                  <Body size={15} tint={color.sub}>
                    {player.photos === 1 ? '1 photo' : `${player.photos} photos`}
                  </Body>
                </PersonRow>
              ))}
            </>
          )}
        </View>
      </ScrollView>

      <View style={{ paddingTop: 14, paddingHorizontal: 20, paddingBottom: bottom, gap: 10 }}>
        {!!error && (
          <Body size={15} weight="semi" tint={color.error} role="alert">
            {error}
          </Body>
        )}
        {finished ? (
          <Button
            main
            label="See how you did"
            onPress={() => router.push({ pathname: '/won/[id]', params: { id: pool.id } })}
          />
        ) : yours ? (
          <Button
            main
            label="See how it’s going"
            onPress={() => router.push({ pathname: '/sponsor/[id]', params: { id: pool.id } })}
          />
        ) : over || (full && !invite) || (shut && !joined) ? (
          <Button
            disabled
            label={over ? 'This pool has ended' : full ? 'This pool is full' : 'Joining has closed'}
            onPress={() => {}}
          />
        ) : !joined ? (
          <Button main label="Join for free" busy={joining} onPress={join} />
        ) : soon ? (
          <Done label={`You’re in. Day 1 is ${dayName(pool.first_day!)}.`} />
        ) : settled ? (
          <Button
            label="See your streak"
            onPress={() => router.dismissTo({ pathname: '/home', params: { tab: 'streak' } })}
          />
        ) : (
          <Button
            main
            label="Take today’s photo"
            onPress={() => router.dismissTo({ pathname: '/home', params: { tab: 'camera', habit: pool.id } })}
          />
        )}
      </View>
    </View>
  );
}

function Fact({ term, fact }: { term: string; fact: string }) {
  return (
    <View accessible style={{ marginBottom: 12 }}>
      <Body size={15} tint={color.sub}>
        {term}
      </Body>
      <Body size={18} weight="semi">
        {fact}
      </Body>
    </View>
  );
}

interface SquaresProps {
  detail: PoolDetail;
  today: string;
  /** Which day of the pool today is. */
  number: number;
  width: number;
}

function Squares({ detail, today, number, width }: SquaresProps) {
  const size = (width - GAP * (ACROSS - 1)) / ACROSS;
  const days = poolDays(detail, today);
  const lit = days.filter((day) => day === 'lit').length;
  const total = detail.pool.duration_days;
  const where = number > total ? `All ${total} days done` : `Day ${number} of ${total}`;
  return (
    <View accessible accessibilityLabel={`${where}. ${lit === 1 ? '1 photo' : `${lit} photos`} approved`}>
      <View style={styles.squares}>
        {days.map((day, i) => (
          <View
            key={i}
            style={[
              { width: size, height: size, borderRadius: 4 },
              day === 'next' ? styles.next : { backgroundColor: day === 'lit' ? color.green : color.dark },
            ]}
          />
        ))}
      </View>
      <Body weight="semi" style={{ marginTop: 8 }}>
        {where}
      </Body>
    </View>
  );
}

const styles = StyleSheet.create({
  // A hair wider than its row, so rounding never drops the last square to the next line.
  squares: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginRight: -1 },
  next: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#A9B2CF' },
});
