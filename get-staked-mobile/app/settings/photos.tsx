import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { LoadingOr } from '@/components/kit/loading-or';
import { Problem } from '@/components/kit/note';
import { Page, Section } from '@/components/kit/page';
import { SwitchRow } from '@/components/kit/switch-row';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useLoad } from '@/hooks/use-load';
import { useAuth } from '@/lib/auth-context';
import { loadSharing, setSharePhotos } from '@/lib/pools';

const WHO = [
  ['You', 'Every photo you’ve taken is under its square.'],
  ['The AI check', 'It looks at each photo once, to see if it counts. It runs on Google’s Gemini.'],
  ['One person, sometimes', 'If the AI can’t tell, a friend or someone in the pool looks and decides.'],
  ['A sponsor, only if you say so', 'It’s off in every pool until you turn it on.'],
];

export default function WhoSeesPhotos() {
  const { user } = useAuth();
  const me = user?.id ?? '';
  const { data, failed, reload } = useLoad(useCallback(() => loadSharing(me), [me]));

  return (
    <Page title="Who can see your photos" lead="Friends only see your squares.">
      {WHO.map(([who, what]) => (
        <View key={who} accessible style={{ marginBottom: 16 }}>
          <Body size={18} weight="bold">
            {who}
          </Body>
          <Body tint={color.sub}>{what}</Body>
        </View>
      ))}

      <Section>Let sponsors use my photos</Section>
      {!data ? (
        <LoadingOr failed={failed} what="your pools" onRetry={reload} />
      ) : data.length ? (
        data.map((pool, i) => <Share key={pool.id} pool={pool} last={i === data.length - 1} />)
      ) : (
        <Body tint={color.sub}>None of your pools has a sponsor.</Body>
      )}
    </Page>
  );
}

function Share({ pool, last }: { pool: { id: string; name: string; on: boolean }; last: boolean }) {
  const [on, setOn] = useState(pool.on);
  const [error, setError] = useState('');
  const change = async (next: boolean) => {
    setOn(next);
    setError('');
    try {
      await setSharePhotos(pool.id, next);
    } catch {
      setOn(!next);
      setError('We couldn’t save that. Try again.');
    }
  };
  return (
    <>
      <SwitchRow
        title={pool.name}
        says={`Let the sponsor of ${pool.name} use my photos`}
        last={last}
        value={on}
        onChange={change}
      />
      <Problem>{error}</Problem>
    </>
  );
}
