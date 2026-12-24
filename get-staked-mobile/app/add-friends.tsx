import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Done } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { LoadingOr } from '@/components/kit/loading-or';
import { Page, Section } from '@/components/kit/page';
import { PersonRow } from '@/components/kit/person-row';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import {
  acceptFriend,
  askToBeFriends,
  findPeople,
  inviteLink,
  isTooMany,
  loadCircle,
  refuseFriend,
  type Person,
} from '@/lib/people';
import { useToday } from '@/lib/today';

const PAUSE_MS = 300;

export default function AddFriends() {
  // Set when someone's invite link opened the app.
  const { friend } = useLocalSearchParams<{ friend?: string }>();
  const { user, profile } = useAuth();
  const { refresh } = useToday();
  const me = user?.id ?? '';
  const { data: circle, failed, reload } = useLoad(useCallback(() => loadCircle(me), [me]));

  const [typed, setTyped] = useState(friend ? `@${friend}` : '');
  const [found, setFound] = useState<Person[] | null>(null);
  const [searchError, setSearchError] = useState('');
  const [askedTooMany, setAskedTooMany] = useState(false);
  /** What you've just said to a request, by who asked. */
  const [answers, setAnswers] = useState<Record<string, 'Added' | 'Declined'>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      findPeople(typed).then(
        (people) => {
          if (!current) return;
          setFound(people);
          setSearchError('');
        },
        (err) =>
          current &&
          setSearchError(
            isTooMany(err)
              ? 'That’s a lot of searches. Try again in an hour.'
              : 'We can’t search right now. Check your connection and try again.',
          ),
      );
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [typed]);

  const buttonFor = (person: Person) => {
    if (circle?.friends.some((one) => one.id === person.id)) return <Done label="Friends" tint={color.sub} />;
    if (circle?.asked.has(person.id)) return <Done label="Asked" />;
    if (answers[person.id] === 'Added') return <Done label="Added" />;
    if (answers[person.id]) return <Done label="Declined" tint={color.sub} />;
    const request = circle?.wants.find((want) => want.person.id === person.id);
    return request ? (
      <View style={styles.pair}>
        <Act
          label="No"
          done="Declined"
          who={person.name}
          onPress={() => answer(person.id, 'Declined', refuseFriend(request.requestId))}
        />
        <Act
          main
          label="Accept"
          done="Added"
          who={person.name}
          onPress={() => answer(person.id, 'Added', acceptFriend(request.requestId))}
        />
      </View>
    ) : (
      <Act
        key="add"
        label="Add"
        done="Asked"
        who={person.name}
        onPress={() =>
          askToBeFriends(me, person.id).catch((err) => {
            if (isTooMany(err)) setAskedTooMany(true);
            throw err;
          })
        }
      />
    );
  };
  const answer = async (who: string, said: 'Added' | 'Declined', saving: Promise<void>) => {
    await saving;
    setAnswers((all) => ({ ...all, [who]: said }));
    if (said === 'Added') refresh();
  };

  return (
    <Page title="Add friends" lead="They’ll see your squares, not your photos.">
      <Field
        label="Find by username"
        placeholder="@username"
        placeholderTextColor={color.sub}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        inputMode="search"
        returnKeyType="search"
        value={typed}
        onChangeText={setTyped}
      />

      {askedTooMany && (
        <Body role="alert">That’s 20 friend requests today. You can ask more people tomorrow.</Body>
      )}
      {searchError ? (
        <Body role="alert">{searchError}</Body>
      ) : found ? (
        found.length ? (
          found.map((person, i) => (
            <PersonRow
              key={person.id}
              name={person.name}
              avatar={person.avatar}
              line={person.username ? `@${person.username}` : undefined}
              last={i === found.length - 1}
            >
              {circle && buttonFor(person)}
            </PersonRow>
          ))
        ) : (
          <Body accessibilityLiveRegion="polite">Nobody here goes by that name.</Body>
        )
      ) : !circle ? (
        <LoadingOr failed={failed} what="your friends" onRetry={reload} />
      ) : (
        <>
          {circle.wants.length > 0 && <Section>Wants to be friends</Section>}
          {circle.wants.map(({ person }, i) => (
            <PersonRow
              key={person.id}
              name={person.name}
              avatar={person.avatar}
              line={`${person.streak} day streak`}
              last={i === circle.wants.length - 1}
            >
              {buttonFor(person)}
            </PersonRow>
          ))}
          {circle.mates.length > 0 && <Section>In your pools</Section>}
          {circle.mates.map(({ person, pool }, i) => (
            <PersonRow
              key={person.id}
              name={person.name}
              avatar={person.avatar}
              line={pool}
              last={i === circle.mates.length - 1}
            >
              {buttonFor(person)}
            </PersonRow>
          ))}
        </>
      )}

      <Button
        label={copied ? 'Link copied' : 'Copy your invite link'}
        onPress={async () => setCopied(await Clipboard.setStringAsync(inviteLink(profile?.username)))}
        style={{ marginTop: 18 }}
      />
    </Page>
  );
}

interface ActProps {
  label: string;
  /** What it says once it's worked. */
  done: string;
  who: string;
  main?: boolean;
  onPress: () => Promise<void>;
}

function Act({ label, done, who, main, onPress }: ActProps) {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  if (state === 'done') return <Done label={done} />;
  const says = state === 'failed' ? 'Try again' : label;
  return (
    <Button
      small
      main={main}
      label={says}
      says={`${says}: ${who}`}
      disabled={state === 'busy'}
      onPress={() => {
        setState('busy');
        onPress().then(
          () => setState('done'),
          (err) => {
            console.warn('Could not update the friend:', err);
            setState('failed');
          },
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 8 },
});
