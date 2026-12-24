import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { Avatar } from '@/components/kit/avatar';
import { Button } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { LoadingOr } from '@/components/kit/loading-or';
import { Label, Page } from '@/components/kit/page';
import { Segments } from '@/components/kit/segments';
import { SwitchRow } from '@/components/kit/switch-row';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { DRAWN } from '@/lib/habits';
import { isTooMany, loadCircle } from '@/lib/people';
import { startPrivatePool } from '@/lib/pools';
import { useToday } from '@/lib/today';

// In the design's order.
const HABITS = ['gym', 'read', 'run', 'sketch', 'water', 'shower'].map((key) =>
  DRAWN.find((habit) => habit.key === key)!,
);
const LENGTHS = [7, 14, 21, 30];

export default function NewPool() {
  const { user } = useAuth();
  const { refresh } = useToday();
  const me = user?.id ?? '';
  const { data, failed, reload } = useLoad(useCallback(() => loadCircle(me), [me]));
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [habit, setHabit] = useState('gym');
  const [days, setDays] = useState(14);
  const [invited, setInvited] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const friends = data?.friends;
  const alone = friends?.length === 0;

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed) return setNameError('Give it a name.');
    setBusy(true);
    setError('');
    try {
      await startPrivatePool(trimmed, habit, days, invited);
      await refresh();
      router.dismissTo({ pathname: '/home', params: { tab: 'pools', made: trimmed } });
    } catch (err) {
      console.warn('Could not start the pool:', err);
      setError(
        isTooMany(err)
          ? 'You’ve started five pools today. You can start another tomorrow.'
          : 'We can’t start your pool right now. Try again in a minute.',
      );
      setBusy(false);
    }
  };

  return (
    <Page
      title="Start your own pool"
      lead="Just you and the people you invite."
      foot={
        <>
          {!!error && (
            <Body size={15} weight="semi" tint={color.error} role="alert" style={{ marginBottom: 10 }}>
              {error}
            </Body>
          )}
          {alone ? (
            <Button main label="Find your friends" onPress={() => router.push('/add-friends')} />
          ) : (
            <Button
              main
              label={friends && !invited.length ? 'Pick at least one friend' : 'Create pool'}
              busy={busy}
              disabled={!invited.length}
              onPress={create}
            />
          )}
        </>
      }
    >
      <Field
        label="Name"
        placeholder="No days off"
        placeholderTextColor={color.sub}
        maxLength={40}
        value={name}
        error={nameError}
        onChangeText={(text) => {
          setName(text);
          setNameError('');
        }}
      />

      <Label>Habit</Label>
      <View style={styles.habits} role="radiogroup" accessibilityLabel="Habit">
        {HABITS.map((one) => (
          <Pressable
            key={one.key}
            accessibilityRole="radio"
            aria-checked={habit === one.key}
            accessibilityLabel={one.name}
            onPress={() => setHabit(one.key)}
            hitSlop={5}
          >
            {habit === one.key && <View style={styles.ring} />}
            <View style={styles.lens}>
              <Art square>{one.art}</Art>
            </View>
          </Pressable>
        ))}
      </View>

      <Label>How long?</Label>
      <Segments
        label="How long"
        value={days}
        options={LENGTHS.map((length) => ({ value: length, label: `${length} days` }))}
        onChange={setDays}
      />

      <Label>Who’s in?</Label>
      {!friends && <LoadingOr failed={failed} what="your friends" onRetry={reload} />}
      {alone && <Body tint={color.sub}>You need a friend on Get Staked first.</Body>}
      {friends?.map((friend, i) => (
        <SwitchRow
          key={friend.id}
          title={friend.name}
          says={`Invite ${friend.name}`}
          picture={<Avatar name={friend.name} uri={friend.avatar} size={48} />}
          last={i === friends.length - 1}
          value={invited.includes(friend.id)}
          onChange={(on) =>
            setInvited((all) => (on ? [...all, friend.id] : all.filter((id) => id !== friend.id)))
          }
        />
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  habits: { flexDirection: 'row', justifyContent: 'space-between' },
  ring: {
    position: 'absolute',
    inset: -6,
    borderWidth: 3,
    borderColor: color.ink,
    borderRadius: 31,
  },
  lens: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden' },
});
