import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Face } from '@/components/drawings/faces';
import { AskCard } from '@/components/kit/ask-card';
import { Button, Done } from '@/components/kit/buttons';
import { LoadingOr } from '@/components/kit/loading-or';
import { Section } from '@/components/kit/page';
import { PersonRow } from '@/components/kit/person-row';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { ago, shortDay } from '@/lib/days';
import { habitQuestion } from '@/lib/habits';
import { decidePhoto, firstName, loadFriendsNews, nudge, type AskedOfYou } from '@/lib/people';
import type { PhotoSource } from '@/lib/photos';
import { useToday, type Friend } from '@/lib/today';

interface Props {
  width: number;
  height: number;
  /** True while this tab is on screen. */
  active: boolean;
}

const addFriends = () => router.push('/add-friends');

export function FriendsPanel({ width, height, active }: Props) {
  const { user, profile } = useAuth();
  const { plainTop } = useFrame();
  const { data: today, refresh } = useToday();
  const me = user!.id;
  const { data: news, reload } = useLoad(
    useCallback(() => loadFriendsNews(me), [me]),
    active,
  );
  /** Your answers, by the player they were about. */
  const [answers, setAnswers] = useState<Record<string, { counts: boolean; pool: string | null }>>({});

  const friends = today?.friends;
  const waiting = new Set(news?.asks.map((ask) => ask.userId));
  const lineFor = (friend: Friend) => {
    const answer = answers[friend.id];
    if (answer?.counts) return answer.pool ? `${answer.pool}, approved by you` : 'Approved by you';
    if (answer) return 'Needs a new photo';
    if (waiting.has(friend.id)) return 'Waiting for your answer';
    if (!friend.posted) return 'No photo yet';
    const when = friend.lastAt ? ago(friend.lastAt) : 'today';
    return friend.lastPool ? `${friend.lastPool}, ${when}` : `Posted ${when}`;
  };
  const nudger = friends?.find((friend) => friend.id === news?.nudgedBy);
  const doneToday = today?.habits.findLast((habit) => habit.status === 'approved');
  const myLine = doneToday
    ? `${doneToday.name}, today`
    : nudger
      ? `${firstName(nudger.name)} nudged you`
      : 'No photo yet';

  const rows = friends && [
    ...friends.map((friend) => ({ friend, streak: friend.streak })),
    { friend: null, streak: today!.streak },
  ];
  rows?.sort((a, b) => b.streak - a.streak);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ width, height, backgroundColor: color.paper }}
      contentContainerStyle={{ paddingTop: plainTop - 8, paddingHorizontal: 20, paddingBottom: 70 }}
    >
      <View style={styles.head}>
        <Title size={52}>Friends</Title>
        <View>
          <Button
            small
            label="Add"
            says={news?.requests ? `Add friends. ${news.requests} waiting for your answer` : 'Add friends'}
            onPress={addFriends}
          />
          {!!news?.requests && (
            <View style={styles.count} pointerEvents="none">
              <Body size={14} weight="bold" maxFontSizeMultiplier={1}>
                {news.requests}
              </Body>
            </View>
          )}
        </View>
      </View>

      {news?.asks.map((ask) => (
        <Asked
          key={ask.id}
          ask={ask}
          onAnswer={(counts) => {
            setAnswers((all) => ({ ...all, [ask.userId]: { counts, pool: ask.pool } }));
            refresh();
          }}
        />
      ))}

      {!friends && (
        <LoadingOr
          failed={!!today}
          what="your friends"
          onRetry={() => {
            refresh();
            reload();
          }}
        />
      )}
      {friends?.length === 0 && (
        <View style={styles.empty}>
          <View
            style={styles.trio}
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {(['maya', 'jordan', 'sam'] as const).map((who) => (
              <View key={who} style={{ marginHorizontal: -10 }}>
                <Face who={who} size={104} />
              </View>
            ))}
          </View>
          <Title size={36} leading={1} style={{ textAlign: 'center' }}>
            Streaks last longer with friends.
          </Title>
          <Body size={17} tint={color.sub} style={styles.lead}>
            They see your squares, and you see theirs.
          </Body>
          <Button main label="Find your friends" onPress={addFriends} style={{ alignSelf: 'stretch' }} />
        </View>
      )}
      {!!friends?.length && (
        <>
          <Section>Longest streaks</Section>
          {rows!.map(({ friend, streak }, i) => (
            <PersonRow
              key={friend?.id ?? 'you'}
              name={friend?.name ?? 'You'}
              initialOf={friend ? null : profile?.display_name}
              avatar={friend ? friend.avatar : (profile?.avatar_url ?? null)}
              line={friend ? lineFor(friend) : myLine}
              last={i === rows!.length - 1}
            >
              {friend && !friend.posted && !waiting.has(friend.id) && !answers[friend.id] && news && (
                <Nudge friend={friend} sent={news.nudged.has(friend.id)} />
              )}
              <Title
                size={32}
                leading={1}
                heading={false}
                style={styles.streak}
                accessibilityLabel={`${streak} day streak`}
              >
                {streak}
              </Title>
            </PersonRow>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function Nudge({ friend, sent }: { friend: Friend; sent: boolean }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  if (sent || state === 'sent') return <Done label="Nudged" />;
  return (
    <Button
      small
      label={state === 'failed' ? 'Try again' : 'Nudge'}
      says={`${state === 'failed' ? 'That didn’t send. Try again to nudge' : 'Nudge'} ${friend.name}`}
      disabled={state === 'sending'}
      onPress={() => {
        setState('sending');
        nudge(friend.id).then(
          () => setState('sent'),
          () => setState('failed'),
        );
      }}
    />
  );
}

/** A photo the AI couldn't decide on. */
function Asked({ ask, onAnswer }: { ask: AskedOfYou; onAnswer: (counts: boolean) => void }) {
  const { height, bottom } = useFrame();
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const question = habitQuestion(ask.pool, ask.who);
  const twin = ask.twin;
  const earlier =
    twin && `${twin.theirs ? `${ask.who}’s photo` : 'someone else’s photo'} from ${shortDay(twin.day)}`;

  const send = async (counts: boolean) => {
    setSending(true);
    setError('');
    try {
      await decidePhoto(ask.id, counts);
      setAnswer(counts);
      onAnswer(counts);
    } catch (err) {
      // Someone else may have answered first, or the player sent a newer photo.
      const taken = (err as { code?: string }).code === '42501';
      setError(taken ? 'This one has already been answered.' : 'That didn’t send. Try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <AskCard
        picture={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${ask.who}’s photo. Open it larger`}
            onPress={() => setOpen(true)}
            style={{ flex: 1 }}
          >
            <Image source={ask.photo} style={{ flex: 1 }} contentFit="cover" />
          </Pressable>
        }
        title={question}
        line={
          answer === true
            ? `Thanks. ${ask.who}’s square is green.`
            : answer === false
              ? `Thanks. ${ask.who} will be asked for a new photo.`
              : earlier
                ? `It looks a lot like ${earlier}. Tap to see both.`
                : 'The AI couldn’t tell, so it’s your call.'
        }
        error={error}
      >
        {answer === null && (
          <>
            <Button
              main
              small
              label="It counts"
              disabled={sending}
              onPress={() => send(true)}
              style={styles.vote}
            />
            <Button
              small
              label="It doesn’t"
              disabled={sending}
              onPress={() => send(false)}
              style={styles.vote}
            />
          </>
        )}
      </AskCard>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.large, { paddingBottom: bottom }]}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Large
              photo={ask.photo}
              height={height * 0.62}
              says={`${ask.who}’s photo`}
              label={twin && 'This one'}
            />
            {twin && (
              <Large
                photo={twin.photo}
                height={height * 0.62}
                says={earlier!}
                label={`${twin.theirs ? 'Earlier' : 'Someone else’s'}, ${shortDay(twin.day)}`}
              />
            )}
          </View>
          <Title size={28} leading={1} tint={color.white} style={{ textAlign: 'center' }}>
            {question}
          </Title>
          {!!ask.shows && (
            <Body tint={color.white} style={{ textAlign: 'center' }}>
              It should show: {ask.shows}
            </Body>
          )}
          <Button
            label="Close"
            onPress={() => setOpen(false)}
            style={{ backgroundColor: color.white, borderColor: color.white }}
          />
        </View>
      </Modal>
    </>
  );
}

interface LargeProps {
  photo?: PhotoSource;
  height: number;
  says: string;
  /** Shown under it when there are two. */
  label?: string;
}

function Large({ photo, height, says, label }: LargeProps) {
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <Image source={photo} style={{ height }} contentFit="contain" accessibilityLabel={says} />
      {!!label && (
        <Body tint={color.white} style={{ textAlign: 'center' }}>
          {label}
        </Body>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  count: {
    position: 'absolute',
    right: -9,
    top: -9,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 5,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.amber,
  },
  empty: { marginTop: 34, alignItems: 'center' },
  trio: { flexDirection: 'row', justifyContent: 'center', marginBottom: 22 },
  lead: { marginTop: 8, marginBottom: 36, textAlign: 'center' },
  streak: { minWidth: 32, textAlign: 'right' },
  vote: { paddingHorizontal: 11 },
  large: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    padding: 20,
    backgroundColor: color.ink,
  },
});
