import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Linking, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { BackButton, Button } from '@/components/kit/buttons';
import { LoadingOr } from '@/components/kit/loading-or';
import { Sprockets } from '@/components/kit/sprockets';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { habitArt } from '@/lib/habits';
import { collect, loadPool, poolTarget, type PoolDetail } from '@/lib/pools';
import { money, payoutLink } from '@/lib/wallet';

/** A pool you've come to the end of. */
export default function PoolFinished() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { backTop, contentTop, bottom, width } = useFrame();
  const me = user?.id ?? '';
  const { data, failed, reload } = useLoad(
    useCallback(async () => {
      await collect(me);
      return { pool: await loadPool(id, me) };
    }, [id, me]),
  );

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: color.amber }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: contentTop,
        paddingBottom: bottom,
      }}
    >
      <StatusBar style="dark" />
      <BackButton top={backTop} />
      {data?.pool?.mine ? (
        <Finished detail={data.pool} width={width} />
      ) : data ? (
        <Body size={17}>You weren’t in this pool.</Body>
      ) : (
        <LoadingOr failed={failed} what="this pool" onRetry={reload} />
      )}
    </ScrollView>
  );
}

function Finished({ detail, width }: { detail: PoolDetail; width: number }) {
  const { pool, mine } = detail;
  const hasWallet = !!useAuth().profile?.wallet_address;
  const [shared, setShared] = useState(false);
  const target = poolTarget(pool);
  const done = Math.min(mine?.days_completed ?? 0, target);
  const score = `${done} for ${target}.`;
  const paid = mine?.payout_tx_signature;
  const reward = pool.sponsor_id && mine?.winnings ? mine.winnings : 0;

  const share = async () => {
    const message = `${pool.name} on Get Staked: ${score} https://getstaked.ca`;
    try {
      await Share.share({ message });
    } catch {
      // Nothing to share with, as in some browsers.
      setShared(await Clipboard.setStringAsync(message));
    }
  };

  return (
    <>
      <View
        style={[styles.film, { width: width + 80 }]}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Sprockets width={width + 80} hole={12} gap={15} height={12} top={7} />
        <Sprockets width={width + 80} hole={12} gap={15} height={12} top={163} />
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flex: 1, height: 130, overflow: 'hidden' }}>
            <Art>{habitArt(pool)}</Art>
          </View>
        ))}
      </View>
      {/* The big digits fill about three quarters of their line, so trim the rest. */}
      <Title size={104} leading={1} maxFontSizeMultiplier={1} style={{ marginVertical: -10 }}>
        {score}
      </Title>
      <Body size={17} style={{ marginTop: 8, marginBottom: 18 }}>
        {done === target
          ? `You finished ${pool.name}. Every single ${target === pool.duration_days ? 'day' : 'week'}.`
          : pool.first_day && mine?.status === 'active'
            ? `${pool.name} has ended. We’re still waiting for an answer on one of your photos.`
            : `${pool.name} is over. You took ${done} of the ${target} photos.`}
      </Body>

      {reward > 0 && (
        <View style={styles.slip}>
          <Body size={15} tint={color.sub}>
            Your reward, in test {pool.prize_coin ?? 'SOL'} with no real value
          </Body>
          <Title size={52} leading={1} heading={false} style={{ marginBottom: 12 }}>
            {money(reward, pool.prize_coin)}
          </Title>
          <Fact term="Paid by" fact="The sponsor" />
          <Fact
            term="Sent to"
            fact={
              paid ? 'Your Phantom wallet' : hasWallet ? 'On its way' : 'Waiting for you to connect a wallet'
            }
          />
        </View>
      )}

      <View style={{ marginTop: 'auto', paddingTop: 16, gap: 10 }}>
        <Button main label={shared ? 'Copied, ready to share' : 'Share it'} onPress={share} />
        {reward > 0 && !paid && !hasWallet && (
          <Button label="Connect your wallet" onPress={() => router.push('/wallet')} />
        )}
        {!!paid && (
          <Button label="See the payout on Solana" onPress={() => Linking.openURL(payoutLink(paid))} />
        )}
      </View>
    </>
  );
}

const Fact = ({ term, fact }: { term: string; fact: string }) => (
  <View accessible style={{ marginBottom: 12 }}>
    <Body size={15} tint={color.sub}>
      {term}
    </Body>
    <Body size={18} weight="semi">
      {fact}
    </Body>
  </View>
);

const styles = StyleSheet.create({
  film: {
    height: 182,
    marginLeft: -60,
    marginBottom: 30,
    paddingVertical: 26,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: color.ink,
    transform: [{ rotate: '-3deg' }],
  },
  slip: { paddingTop: 16, paddingHorizontal: 18, paddingBottom: 6, backgroundColor: color.white },
});
