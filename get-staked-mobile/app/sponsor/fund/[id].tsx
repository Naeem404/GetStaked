import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { LoadingOr } from '@/components/kit/loading-or';
import { Page } from '@/components/kit/page';
import { FundScreen } from '@/components/sponsor/fund-screen';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { loadChallenge } from '@/lib/sponsor';

/** A challenge that was saved but never paid for. */
export default function FundSaved() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, failed, reload } = useLoad(
    useCallback(async () => ({ challenge: await loadChallenge(id) }), [id]),
  );
  const c = data?.challenge;
  if (!c || c.kind !== 'unfunded' || !c.vault_address) {
    return (
      <Page title="Fund it." back={color.sky} lead={data ? 'There’s nothing to pay here.' : undefined}>
        {!data && <LoadingOr failed={failed} what="this challenge" onRetry={reload} />}
      </Page>
    );
  }
  return (
    <FundScreen
      draft={{ ...c, coin: c.coin === 'USDC' ? 'USDC' : 'SOL' }}
      saved={{ id: c.id, vault: c.vault_address }}
    />
  );
}
