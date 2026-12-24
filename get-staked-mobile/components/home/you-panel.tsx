import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Circle, Path } from 'react-native-svg';
import { Avatar } from '@/components/kit/avatar';
import { Button, Icon, TextButton } from '@/components/kit/buttons';
import { LineRow } from '@/components/kit/line-row';
import { Problem } from '@/components/kit/note';
import { Section } from '@/components/kit/page';
import { Radio } from '@/components/kit/radio';
import { SwitchRow } from '@/components/kit/switch-row';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { loadRewards } from '@/lib/pools';
import { planReminders, setReminder, wantsReminder } from '@/lib/reminders';
import type { Coach } from '@/lib/setup';
import { useToday } from '@/lib/today';
import { money } from '@/lib/wallet';
import { coachSample } from '@/supabase/functions/voice-coach/lines';

const COACHES: { id: Coach; name: string }[] = [
  { id: 'drill_sergeant', name: 'Drill Sergeant' },
  { id: 'hype_beast', name: 'Hype Beast' },
  { id: 'gentle_guide', name: 'Gentle Guide' },
];

interface Props {
  width: number;
  height: number;
  /** True while this tab is on screen. */
  active: boolean;
}

export function YouPanel({ width, height, active }: Props) {
  const { user, profile } = useAuth();
  const { plainTop } = useFrame();
  const { data: today } = useToday();
  const me = user!.id;
  const { data: rewards, failed } = useLoad(
    useCallback(() => loadRewards(me), [me]),
    active,
  );
  const days = (n: number) => (n === 1 ? '1 day' : `${n} days`);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ width, height, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: plainTop - 8, paddingHorizontal: 20, paddingBottom: 70 }}
    >
      <View style={styles.me}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change your name and picture"
          onPress={() => router.push('/settings/name')}
        >
          <Avatar
            name={profile?.display_name || 'You'}
            uri={profile?.avatar_url}
            size={84}
            back={color.amber}
          />
        </Pressable>
        <View style={{ flex: 1, paddingBottom: 18 }}>
          <View style={styles.head}>
            <Title size={52}>You</Title>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => router.push('/settings')}
              style={styles.round}
            >
              <Icon color={color.ink}>
                <Path d="M4 8h12M22 8h2M4 20h2M12 20h12" />
                <Circle cx={19} cy={8} r={3} />
                <Circle cx={9} cy={20} r={3} />
              </Icon>
            </Pressable>
          </View>
          <Body size={17} tint={color.sub} style={{ marginTop: 8 }}>
            {today ? `${today.streak} day streak, ${days(today.proven)} proven` : ' '}
          </Body>
        </View>
      </View>

      <Section>Rewards</Section>
      {profile?.wallet_address ? (
        <LineRow
          title="Phantom wallet"
          line="Rewards are sent here"
          end={
            <Body size={16} weight="bold" tint={color.greenDeep}>
              Connected
            </Body>
          }
          onPress={() => router.push('/wallet')}
        />
      ) : (
        <LineRow
          title="Phantom wallet"
          line="Only needed to receive a reward"
          end={
            <Button small label="Connect" says="Connect your wallet" onPress={() => router.push('/wallet')} />
          }
        />
      )}
      {rewards?.map((reward) => (
        <LineRow
          key={reward.poolId}
          title={reward.name}
          line={`Finished, ${reward.done} for ${reward.target}`}
          end={<Amount value={reward.prize} coin={reward.coin} />}
          onPress={() => router.push({ pathname: '/won/[id]', params: { id: reward.poolId } })}
        />
      ))}
      {rewards?.length === 0 && (
        <LineRow title="Paid to you" line="Finish a pool to earn your first one" end={<Amount value={0} />} />
      )}
      {!rewards && failed && <LineRow title="Paid to you" line="We can’t load your rewards right now" />}

      <Section>Sponsor</Section>
      <LineRow
        title="Sponsor a challenge"
        line="Put up a prize and see who finishes"
        onPress={() => router.push('/sponsor')}
      />

      <Section>Your coach’s voice</Section>
      <Voices streak={today?.streak ?? 0} />
      <Reminder todayDone={!!today?.counts[today.day]} />
    </ScrollView>
  );
}

const Amount = ({ value, coin }: { value: number; coin?: string }) => (
  <Title size={32} leading={1} heading={false}>
    {money(value, coin)}
  </Title>
);

function Voices({ streak }: { streak: number }) {
  const { profile, updateProfile } = useAuth();
  const [picked, setPicked] = useState<Coach | null>(null);
  const [error, setError] = useState('');
  const coach = picked ?? profile?.coach_persona ?? 'hype_beast';
  const hoursLeft = 24 - new Date().getHours();

  const pick = async (next: Coach) => {
    setPicked(next);
    setError('');
    const { error: failed } = await updateProfile({ coach_persona: next });
    // Back to whatever is saved, unless they've moved on to another one.
    setPicked((now) => (now === next ? null : now));
    if (failed) setError('We couldn’t save that. Try again.');
  };

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Your coach’s voice">
      {COACHES.map(({ id, name }) => (
        <LineRow
          key={id}
          title={name}
          line={`“${coachSample(id, streak, hoursLeft)}”`}
          picture={<Radio on={coach === id} />}
          end={<View />}
          accessibilityRole="radio"
          aria-checked={coach === id}
          onPress={() => pick(id)}
        />
      ))}
      <Problem>{error}</Problem>
    </View>
  );
}

function Reminder({ todayDone }: { todayDone: boolean }) {
  const [on, setOn] = useState(false);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    wantsReminder().then(setOn);
  }, []);

  const change = async (next: boolean) => {
    setOn(next);
    setBlocked(false);
    if (await setReminder(next)) return planReminders(todayDone);
    // The phone said no, so don't leave the switch looking on.
    setOn(false);
    setBlocked(true);
    await setReminder(false);
  };

  return (
    <View style={{ marginTop: 14 }}>
      <SwitchRow
        title="Remind me at 6pm"
        note="Only if today’s square is still dark"
        value={on}
        onChange={change}
      />
      {blocked && (
        <View style={{ marginTop: 12, gap: 8, alignItems: 'flex-start' }}>
          <Body size={15} role="alert">
            Your phone is blocking notifications from Get Staked.
          </Body>
          <TextButton label="Open your phone’s settings" onPress={() => Linking.openSettings()} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  me: { marginBottom: 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  head: {
    minHeight: 54,
    marginVertical: -3,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  round: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
