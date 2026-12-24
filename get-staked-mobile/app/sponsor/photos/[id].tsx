import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Button, Tick } from '@/components/kit/buttons';
import { Page } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { savePhotos } from '@/lib/save-photos';
import { loadChallenge, loadSharedPhotos } from '@/lib/sponsor';

/** Photos from the players who said the sponsor can use them. */
export default function VerifiedPhotos() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useFrame();
  const { data, failed, reload } = useLoad(
    useCallback(async () => {
      const [challenge, photos] = await Promise.all([loadChallenge(id), loadSharedPhotos(id)]);
      return { challenge, photos: photos.filter((one) => one.photo) };
    }, [id]),
  );
  const [picked, setPicked] = useState<string[]>([]);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'blocked' | 'failed'>('idle');
  const each = (width - 40 - 12) / 2;
  const from = data?.challenge?.shared ?? 0;

  const toggle = (one: string) => {
    setState('idle');
    setPicked((all) => (all.includes(one) ? all.filter((p) => p !== one) : [...all, one]));
  };
  const save = async () => {
    setState('saving');
    try {
      const chosen = data!.photos.filter((one) => picked.includes(one.id));
      setState(await savePhotos(chosen.map((one) => one.photo!)));
    } catch (err) {
      console.warn('Could not save the photos:', err);
      setState('failed');
    }
  };

  const label =
    state === 'saved'
      ? 'Saved'
      : picked.length
        ? `Save ${picked.length === 1 ? '1 photo' : `${picked.length} photos`}`
        : 'Tap photos to pick them';
  const problem =
    state === 'blocked'
      ? 'Your phone won’t let us save photos. You can allow it in its settings.'
      : state === 'failed'
        ? 'We couldn’t save those. Try again.'
        : '';

  return (
    <Page
      title="They showed up."
      dark
      back={color.ink}
      lead={
        data?.photos.length
          ? `${data.challenge?.name}. Photos from the ${from === 1 ? 'player' : `${from} players`} who said you can use them.`
          : undefined
      }
      foot={
        !!data?.photos.length && (
          <>
            {!!problem && (
              <Body weight="semi" tint={color.white} role="alert" style={{ marginBottom: 10 }}>
                {problem}
              </Body>
            )}
            {state === 'blocked' ? (
              <Button main label="Open your phone’s settings" onPress={() => Linking.openSettings()} />
            ) : (
              <Button
                main
                label={label}
                busy={state === 'saving'}
                disabled={!picked.length || state === 'saved'}
                onPress={save}
              />
            )}
          </>
        )
      }
    >
      {!data &&
        (failed ? (
          <View style={{ gap: 18 }}>
            <Body size={17} tint={color.white} role="alert">
              We can’t load the photos. Check your connection and try again.
            </Body>
            <Button main label="Try again" onPress={reload} />
          </View>
        ) : (
          <ActivityIndicator color={color.white} accessibilityLabel="Loading" style={{ marginTop: 40 }} />
        ))}
      {data?.photos.length === 0 && (
        <Body size={17} tint={color.white}>
          Nobody is sharing photos right now. Players can change their mind at any time.
        </Body>
      )}
      <View style={styles.wall}>
        {data?.photos.map((one) => {
          const on = picked.includes(one.id);
          return (
            <Pressable
              key={one.id}
              accessibilityRole="checkbox"
              aria-checked={on}
              accessibilityLabel={`${one.name}’s photo, day ${one.day}`}
              onPress={() => toggle(one.id)}
              style={{ width: each }}
            >
              <Image
                source={one.photo}
                contentFit="cover"
                style={{ height: 142, backgroundColor: color.dark }}
              />
              {on && <View style={styles.ring} />}
              <View style={[styles.box, on && { backgroundColor: color.green }]}>{on && <Tick />}</View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, paddingTop: 5 }}>
                <Body size={15} tint={color.amber} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {one.name}
                </Body>
                <Body size={15} tint={color.amber}>
                  Day {one.day}
                </Body>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  wall: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginRight: -1 },
  ring: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    height: 150,
    borderWidth: 4,
    borderColor: color.green,
  },
  box: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 7,
    borderWidth: 3,
    borderColor: color.white,
    backgroundColor: '#1B203399',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
