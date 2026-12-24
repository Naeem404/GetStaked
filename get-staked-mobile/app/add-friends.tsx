import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Button, Done } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { LoadingOr } from '@/components/kit/loading-or';
import { Page, Section } from '@/components/kit/page';
import { PersonRow } from '@/components/kit/person-row';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { acceptFriend, askToBeFriends, findPeople, inviteLink, loadCircle, type Person } from '@/lib/people';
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
  const [searchFailed, setSearchFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      findPeople(typed, me).then(
        (people) => {
          if (!current) return;
          setFound(people);
          setSearchFailed(false);
        },
        () => current && setSearchFailed(true),
      );
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [typed, me]);

  const buttonFor = (person: Person) => {
    if (circle?.friends.some((one) => one.id === person.id)) return <Done label="Friends" tint={color.sub} />;
    if (circle?.asked.has(person.id)) return <Done label="Asked" />;
    const request = circle?.wants.find((want) => want.person.id === person.id);
    return request ? (
      <Act
        key="accept"
        main
        label="Accept"
        done="Added"
        who={person.name}
        onPress={() => accept(request.requestId)}
      />
    ) : (
      <Act
        key="add"
        label="Add"
        done="Asked"
        who={person.name}
        onPress={() => askToBeFriends(me, person.id)}
      />
    );
  };
  const accept = async (requestId: string) => {
    await acceptFriend(requestId);
    refresh();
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

      {searchFailed ? (
        <Body role="alert">We can’t search right now. Check your connection and try again.</Body>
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
