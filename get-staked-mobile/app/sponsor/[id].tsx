import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Path } from 'react-native-svg';
import { Button, Icon } from '@/components/kit/buttons';
import { LoadingOr } from '@/components/kit/loading-or';
import { Problem } from '@/components/kit/note';
import { Page, Section } from '@/components/kit/page';
import { Sprockets } from '@/components/kit/sprockets';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { DayChart } from '@/components/sponsor/day-chart';
import { OUT, Spots } from '@/components/sponsor/spots';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import {
  loadChallenge,
  loadSharedPhotos,
  noteOf,
  rateOf,
  stateOf,
  takeBackWords,
  type Challenge,
  type SharedPhoto,
} from '@/lib/sponsor';
import { takeBack, VaultError, vaultProblem } from '@/lib/vault';
import { money } from '@/lib/wallet';

/** One of your challenges: who's still in, the money, and the photos you may use. */
export default function SponsoredPool() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, reload } = useLoad(
    useCallback(async () => {
      const challenge = await loadChallenge(id);
      const photos = challenge?.shared ? await loadSharedPhotos(id).catch(() => []) : [];
      return { challenge, photos };
    }, [id]),
  );
  if (!data?.challenge || data.challenge.kind === 'unfunded') {
    return (
      <Page title={data ? 'Not here' : ' '} lead={data ? 'We can’t find this challenge.' : undefined}>
        {!data && <LoadingOr failed={failed} what="this challenge" onRetry={reload} />}
      </Page>
    );
  }
  return <Loaded challenge={data.challenge} photos={data.photos} reload={reload} />;
}

function Loaded({
  challenge: c,
  photos,
  reload,
}: {
  challenge: Challenge;
  photos: SharedPhoto[];
  reload: () => Promise<void>;
}) {
  const { width } = useFrame();
  const inside = width - 40;
  const rate = rateOf(c);
  const out = c.kind === 'done' ? c.joined - c.still - c.waiting : c.joined - c.still;
  const empty = c.spots - c.joined;
  const note = noteOf(c);
  const kept = c.kind === 'open' ? 'Joined' : c.kind === 'done' ? 'Finished' : 'Still in';

  return (
    <Page title={c.name} lead={stateOf(c)}>
      <View accessible style={styles.big}>
        {/* The digits fill about three quarters of their line, so trim the rest. */}
        <Title size={128} leading={1} heading={false} maxFontSizeMultiplier={1} style={styles.rate}>
          {rate.percent}
        </Title>
        <View style={{ flex: 1 }}>
          <Title size={28} leading={0.98} heading={false} style={{ marginBottom: 6 }}>
            {rate.word}
          </Title>
          <Body tint={color.sub}>{rate.of}</Body>
        </View>
      </View>

      <Spots still={c.still} out={c.joined - c.still} empty={empty} width={inside} />
      <View style={styles.key}>
        <Key look={{ backgroundColor: color.green }} text={`${kept}, ${c.still}`} />
        {out > 0 && (
          <Key
            look={{ backgroundColor: OUT }}
            text={`${c.kind === 'done' ? 'Didn’t finish' : 'Dropped out'}, ${out}`}
          />
        )}
        {empty > 0 && <Key look={styles.emptyKey} text={`Empty, ${empty}`} />}
      </View>

      <TakeBack challenge={c} reload={reload} />
      {!!note && (
        <Body tint={color.sub} style={{ marginTop: 16 }}>
          {note}
        </Body>
      )}

      <Section>Verified photos</Section>
      {photos.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Verified photos from ${players(c.shared)} who said yes`}
          onPress={() => router.push({ pathname: '/sponsor/photos/[id]', params: { id: c.id } })}
          style={[styles.film, { width }]}
        >
          <Sprockets width={width} hole={11} gap={14} height={11} top={8} />
          <Sprockets width={width} hole={11} gap={14} height={11} top={126} />
          <View style={styles.strip}>
            {photos.slice(0, 4).map((one) => (
              <Image key={one.id} source={one.photo} contentFit="cover" style={styles.frame} />
            ))}
          </View>
          <View style={styles.see}>
            <Body weight="bold" tint={color.amber}>
              From {players(c.shared)} who said yes
            </Body>
            <Icon size={22} color={color.amber}>
              <Path d="M11 6l8 8-8 8" />
            </Icon>
          </View>
        </Pressable>
      ) : (
        <Body size={17} tint={color.sub} style={{ marginTop: 4 }}>
          {c.kind === 'open'
            ? 'Photos show up here once the challenge starts.'
            : c.shared
              ? 'We can’t load the photos right now.'
              : 'Nobody has said you can use their photos yet.'}
        </Body>
      )}

      {c.by_day.length > 0 && <DayChart byDay={c.by_day} days={c.days} width={inside} />}
    </Page>
  );
}

const players = (n: number) => (n === 1 ? '1 player' : `${n} players`);

const Key = ({ look, text }: { look: object; text: string }) => (
  <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
    <View style={[{ width: 16, height: 16, borderRadius: 4 }, look]} />
    <Body size={15}>{text}</Body>
  </View>
);

function TakeBack({ challenge: c, reload }: { challenge: Challenge; reload: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const words = takeBackWords(c);
  if (!words) return null;
  const amount = money(c.back, c.coin);

  const take = async () => {
    if (!sure) return setSure(true);
    setBusy(true);
    setError('');
    try {
      await takeBack(c.id);
      await reload();
    } catch (err) {
      setError(vaultProblem(err));
      if (err instanceof VaultError && err.reason === 'no_wallet') router.push('/wallet');
    }
    setSure(false);
    setBusy(false);
  };

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.take, !words.take && { backgroundColor: '#CFEBDB' }]}
    >
      <Title size={28} leading={1}>
        {words.why}
      </Title>
      {!!words.keep && <Body style={{ marginTop: 4 }}>{words.keep}</Body>}
      {words.take && (
        <View style={{ marginTop: 12 }}>
          <Problem>{error}</Problem>
          <Button
            light
            label={busy ? 'Sending it…' : sure ? `Yes, send ${amount} to my wallet` : `Take back ${amount}`}
            busy={busy}
            onPress={take}
            style={{ backgroundColor: color.ink, borderColor: color.ink }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  big: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 18 },
  rate: { marginTop: -17, marginBottom: -16, letterSpacing: -1.28 },
  key: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 4, marginTop: 12 },
  emptyKey: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#7C88AB' },
  take: { marginTop: 20, padding: 16, backgroundColor: color.amber },
  film: { marginTop: 4, marginLeft: -20, paddingTop: 27, backgroundColor: color.ink },
  strip: { flexDirection: 'row', gap: 9, paddingLeft: 20, overflow: 'hidden' },
  frame: { width: 112, height: 91, backgroundColor: color.dark },
  see: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 27,
    paddingHorizontal: 20,
    paddingBottom: 13,
  },
});
