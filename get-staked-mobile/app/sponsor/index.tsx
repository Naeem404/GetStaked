import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { BackButton, Button } from '@/components/kit/buttons';
import { LoadingOr } from '@/components/kit/loading-or';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { categoryArt } from '@/lib/habits';
import { held, loadChallenges, rateOf, stateOf, total, type Challenge } from '@/lib/sponsor';
import { money, plain } from '@/lib/wallet';

const PALE = '#C9D1E6';

export default function SponsorHome() {
  const { backTop, contentTop, bottom } = useFrame();
  const [active, setActive] = useState(false);
  // Loads again on the way back from a challenge, because its money may have moved.
  useFocusEffect(
    useCallback(() => {
      setActive(true);
      return () => setActive(false);
    }, []),
  );
  const { data, failed, reload } = useLoad(loadChallenges, active);
  const sum = (coin: string, of: (c: Challenge) => number) =>
    (data ?? []).reduce((all, c) => (c.coin === coin ? all + of(c) : all), 0);
  const both = (of: (c: Challenge) => number) => {
    const usdc = sum('USDC', of);
    return money(sum('SOL', of), 'SOL') + (usdc ? ` and ${money(usdc, 'USDC')}` : '');
  };
  const usdc = sum('USDC', held);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 16 }}>
        <BackButton light top={backTop} />
        <View style={[styles.top, { paddingTop: contentTop }]}>
          <Title size={50} tint={color.white}>
            Your pools
          </Title>
          <View accessible style={{ marginTop: 20 }}>
            <Body tint={PALE}>In the vault</Body>
            <Title size={92} leading={1} tint={color.white} heading={false} style={{ marginVertical: -6 }}>
              {data ? `${plain(sum('SOL', held))} ` : ' '}
              {data && (
                <Title size={44} tint={color.white} heading={false}>
                  SOL
                </Title>
              )}
            </Title>
            {usdc > 0 && (
              <Title size={30} leading={1} tint={color.white} heading={false} style={{ marginTop: 8 }}>
                and {money(usdc, 'USDC')}
              </Title>
            )}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 36, rowGap: 8, marginTop: 18 }}>
            <Sum term="Paid to winners" fact={data ? both((c) => c.paid) : ' '} />
            <Sum term="Ready to take back" fact={data ? both((c) => c.back) : ' '} />
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
          {!data && <LoadingOr failed={failed} what="your pools" onRetry={reload} />}
          {data?.length === 0 && (
            <View style={{ paddingTop: 34 }}>
              <Title size={38}>Nothing here yet.</Title>
              <Body size={17} tint={color.sub} style={{ marginTop: 8 }}>
                Set a challenge, put up a prize and watch people show up for it.
              </Body>
            </View>
          )}
          {data?.map((c) => (
            <Row key={c.id} challenge={c} />
          ))}
        </View>
      </ScrollView>
      <View style={{ paddingTop: 14, paddingHorizontal: 20, paddingBottom: bottom }}>
        <Button main label="New challenge" onPress={() => router.push('/sponsor/new')} />
      </View>
    </View>
  );
}

const Sum = ({ term, fact }: { term: string; fact: string }) => (
  <View accessible>
    <Body size={15} tint={PALE}>
      {term}
    </Body>
    <Title size={30} leading={1.1} tint={color.white} heading={false}>
      {fact}
    </Title>
  </View>
);

function Row({ challenge: c }: { challenge: Challenge }) {
  const draft = c.kind === 'unfunded';
  const rate = rateOf(c);
  const flag = draft
    ? `${money(total(c), c.coin)} to put in`
    : c.back > 0
      ? `${money(c.back, c.coin)} to take back`
      : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[c.name, stateOf(c), !draft && `${rate.percent} ${rate.word}`, flag]
        .filter(Boolean)
        .join(', ')}
      onPress={() =>
        router.push({ pathname: draft ? '/sponsor/fund/[id]' : '/sponsor/[id]', params: { id: c.id } })
      }
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.pic}>
        <Art square>{categoryArt(c.category)}</Art>
      </View>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Title size={25} leading={1.05} heading={false}>
          {c.name}
        </Title>
        <Body size={15} tint={color.sub}>
          {stateOf(c)}
        </Body>
        {!!flag && (
          <View style={styles.flag}>
            <Body size={15} weight="semi">
              {flag}
            </Body>
          </View>
        )}
      </View>
      {!draft && (
        <View style={{ alignItems: 'flex-end' }}>
          <Title size={34} leading={1} heading={false}>
            {rate.percent}
          </Title>
          <Body size={14} tint={color.sub}>
            {rate.word}
          </Body>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20, paddingBottom: 20, backgroundColor: color.ink },
  row: {
    minHeight: 84,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  pic: { width: 58, height: 58, overflow: 'hidden' },
  flag: { marginTop: 5, paddingVertical: 2, paddingHorizontal: 8, backgroundColor: color.amber },
});
