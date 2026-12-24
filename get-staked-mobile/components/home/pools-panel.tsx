import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { AskCard } from '@/components/kit/ask-card';
import { Button, Done } from '@/components/kit/buttons';
import { LoadingOr } from '@/components/kit/loading-or';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { habitArt, habitLine } from '@/lib/habits';
import {
  acceptInvite,
  declineInvite,
  joinPool,
  joinProblem,
  loadPools,
  type Pool,
  type PoolInvite,
} from '@/lib/pools';
import { useToday } from '@/lib/today';

interface Props {
  width: number;
  height: number;
  /** True while this tab is on screen. */
  active: boolean;
  /** The private pool that was just started. */
  made: string | undefined;
}

export function PoolsPanel({ width, height, active, made }: Props) {
  const { user } = useAuth();
  const { plainTop } = useFrame();
  const { refresh } = useToday();
  const me = user!.id;
  const { data, failed, reload } = useLoad(
    useCallback(() => loadPools(me), [me]),
    active,
  );
  const card = (width - 40 - 14) / 2;
  const sponsored = data?.pools.some((pool) => pool.sponsor_id);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ width, height, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: plainTop - 8, paddingHorizontal: 20, paddingBottom: 70 }}
    >
      <Title size={52}>Pools</Title>
      <Body size={17} tint={color.sub} style={{ marginTop: 8, marginBottom: 18 }}>
        {sponsored
          ? 'Free to join. A sponsor pays the reward, and you lose nothing if you miss a day.'
          : 'Free to join. Miss a day and you lose nothing.'}
      </Body>

      {!data && <LoadingOr failed={failed} what="the pools" onRetry={reload} />}
      {!!data?.invites.length && (
        <View style={{ marginTop: -16, marginBottom: 22 }}>
          {data.invites.map((invite) => (
            <Invite
              key={invite.id}
              invite={invite}
              onAccept={async () => {
                await acceptInvite(invite.id, me);
                refresh();
              }}
            />
          ))}
        </View>
      )}
      <View style={styles.cards}>
        {data?.pools.map((pool) => (
          <Card
            key={pool.id}
            pool={pool}
            width={card}
            joined={pool.joined}
            finished={pool.finished}
            yours={pool.first_day ? pool.sponsor_id === me : false}
            onJoin={async () => {
              await joinPool(pool.id, me);
              refresh();
            }}
          />
        ))}
      </View>
      {data?.pools.length === 0 && <Body size={17}>There’s nothing open to join right now.</Body>}
      {data && (
        <Button
          label={made ? `“${made}” is ready. Start another` : 'Start a private pool with friends'}
          onPress={() => router.push('/new-pool')}
          style={{ marginTop: 18 }}
        />
      )}
    </ScrollView>
  );
}

interface CardProps {
  pool: Pool;
  width: number;
  joined: boolean;
  finished: boolean;
  /** You're the sponsor, so you can't join it. */
  yours: boolean;
  onJoin: () => Promise<void>;
}

function Card({ pool, width, joined, finished, yours, onJoin }: CardProps) {
  const [state, setState] = useState<'idle' | 'joining' | 'joined'>('idle');
  const [error, setError] = useState('');

  const join = async () => {
    setState('joining');
    setError('');
    try {
      await onJoin();
      setState('joined');
    } catch (err) {
      setState('idle');
      setError(joinProblem(err));
    }
  };

  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${pool.name}. ${habitLine(pool)}, ${pool.duration_days} days`}
        onPress={() => router.push({ pathname: '/pool/[id]', params: { id: pool.id } })}
      >
        <View style={{ height: 138, overflow: 'hidden' }}>
          <Art>{habitArt(pool)}</Art>
        </View>
        <Title size={25} leading={1} heading={false} style={{ marginTop: 8 }}>
          {pool.name}
        </Title>
        <Body size={15} tint={color.sub} style={{ marginTop: 3, marginBottom: 9 }}>
          {habitLine(pool)}
          {'\n'}
          {pool.duration_days} days
        </Body>
      </Pressable>
      {!!error && (
        <Body size={15} weight="semi" tint={color.error} role="alert" style={{ marginBottom: 8 }}>
          {error}
        </Body>
      )}
      {joined || yours || state === 'joined' ? (
        <Done
          label={yours ? 'Yours' : finished ? 'Finished' : 'Joined'}
          tint={color.greenDeep}
          style={{ paddingLeft: 2 }}
        />
      ) : (
        <Button
          main
          small
          label="Join"
          says={`Join ${pool.name}`}
          disabled={state === 'joining'}
          onPress={join}
          style={{ alignSelf: 'flex-start' }}
        />
      )}
    </View>
  );
}

function Invite({ invite, onAccept }: { invite: PoolInvite; onAccept: () => Promise<void> }) {
  const [state, setState] = useState<'idle' | 'sending' | 'in' | 'no'>('idle');
  const [error, setError] = useState('');
  const { pool, from } = invite;

  const answer = async (yes: boolean) => {
    setState('sending');
    setError('');
    try {
      await (yes ? onAccept() : declineInvite(invite.id));
      setState(yes ? 'in' : 'no');
    } catch (err) {
      setState('idle');
      setError(yes ? joinProblem(err) : 'That didn’t send. Try again.');
    }
  };

  return (
    <AskCard
      picture={<Art square>{habitArt(pool)}</Art>}
      title={`${from} invited you`}
      line={
        state === 'in'
          ? `You’re in “${pool.name}”. Take today’s photo to get going.`
          : state === 'no'
            ? `OK. You won’t be in “${pool.name}”.`
            : `“${pool.name}”. ${habitLine(pool)}, ${pool.duration_days} days.`
      }
      error={error}
    >
      {(state === 'idle' || state === 'sending') && (
        <>
          <Button
            main
            small
            label="Join"
            says={`Join ${pool.name}`}
            disabled={state === 'sending'}
            onPress={() => answer(true)}
          />
          <Button
            small
            label="No thanks"
            disabled={state === 'sending'}
            onPress={() => answer(false)}
            style={{ paddingHorizontal: 11 }}
          />
        </>
      )}
    </AskCard>
  );
}

const styles = StyleSheet.create({
  cards: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 20 },
});
