import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { Button, TextButton } from '@/components/kit/buttons';
import { Problem } from '@/components/kit/note';
import { Page } from '@/components/kit/page';
import { Body, Title } from '@/components/kit/text';
import { usePhantomWallet } from '@/components/wallet/phantom';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { categoryArt } from '@/lib/habits';
import { bareRule, capital } from '@/lib/sponsor';
import {
  cancelChallenge,
  checkFunded,
  createChallenge,
  depositFrom,
  vaultProblem,
  type Draft,
} from '@/lib/vault';
import { money } from '@/lib/wallet';

interface Props {
  draft: Pick<Draft, 'name' | 'category' | 'rule' | 'days' | 'prize' | 'coin' | 'spots'>;
  /** How long people can join for, when it isn't set in stone yet. */
  joinDays?: number;
  /** For one that was saved earlier: its id and its vault's address. */
  saved?: { id: string; vault: string };
  /** Saves a new one. */
  toSave?: Draft;
  step?: number;
}

const CHECKS = 20;
const CHECK_EVERY_MS = 3000;
type Busy = 'making' | 'approving' | 'arriving' | 'checking' | 'cancelling';

/** The last step: put the prizes in the vault. */
export function FundScreen({ draft, joinDays, saved, toSave, step }: Props) {
  const { profile } = useAuth();
  const phantom = usePhantomWallet();
  const [busy, setBusy] = useState<Busy | null>(null);
  const [error, setError] = useState('');
  const [vault, setVault] = useState(saved ?? null);
  // Showing the address, to send it from any wallet.
  const [byHand, setByHand] = useState(!!saved && !phantom.address);
  const [copied, setCopied] = useState(false);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);

  const sum = money(draft.prize * draft.spots, draft.coin);
  const connected = !!profile?.wallet_address;

  /** Saves it once, however often the button is pressed. */
  const save = async () => {
    if (vault) return vault;
    const made = await createChallenge(toSave!);
    setVault(made);
    return made;
  };

  const arrived = (id: string) => {
    if (gone.current) return;
    // Start the way back from "Your pools", so nobody can fund the same one twice.
    router.dismissTo('/sponsor');
    router.push({
      pathname: '/sponsor/funded',
      params: { id, spots: String(draft.spots), sum },
    });
  };

  const run = async (first: Busy, work: () => Promise<void>) => {
    setBusy(first);
    setError('');
    try {
      await work();
    } catch (err) {
      setError(vaultProblem(err));
    }
    if (!gone.current) setBusy(null);
  };

  const deposit = () => {
    if (!connected) return router.push('/wallet');
    return run('making', async () => {
      const { id } = await save();
      if (!phantom.address) return setByHand(true);
      const transaction = await depositFrom(id, phantom.address);
      if (transaction) {
        setBusy('approving');
        try {
          await phantom.send(transaction);
        } catch (err) {
          console.warn('Phantom did not send it:', err);
          setError(
            'Phantom didn’t send it. Check you have enough devnet ' + draft.coin + ', then try again.',
          );
          return;
        }
      }
      setBusy('arriving');
      for (let i = 0; i < CHECKS && !gone.current; i++) {
        if ((await checkFunded(id)).funded) return arrived(id);
        await new Promise((done) => setTimeout(done, CHECK_EVERY_MS));
      }
      setError('It hasn’t arrived yet. Solana can be slow. Tap again to check, and you won’t pay twice.');
    });
  };

  const check = () =>
    run('checking', async () => {
      const answer = await checkFunded(vault!.id);
      if (answer.funded) return arrived(vault!.id);
      setError(
        answer.held
          ? `${money(answer.held, draft.coin)} of ${sum} has arrived so far.`
          : 'Nothing has arrived yet. It can take a minute.',
      );
    });

  const cancel = () =>
    run('cancelling', async () => {
      await cancelChallenge(vault!.id);
      router.dismissTo('/sponsor');
    });

  const busyLabel =
    busy === 'approving' ? 'Approve it in Phantom…' : busy === 'arriving' ? 'Waiting for Solana…' : null;
  const running = busy === 'making' || busy === 'approving' || busy === 'arriving';

  return (
    <Page
      // Starts from the top again when the address appears there.
      key={byHand ? 'address' : 'deposit'}
      title="Fund it."
      back={color.sky}
      step={step}
      foot={
        <>
          <Problem>{error}</Problem>
          {byHand && vault ? (
            <Button main label="I’ve sent it" busy={busy === 'checking'} disabled={!!busy} onPress={check} />
          ) : (
            <Button
              main
              label={busyLabel ?? (connected ? `Deposit ${sum}` : 'Connect Phantom')}
              busy={running}
              disabled={!!busy}
              onPress={deposit}
            />
          )}
          <Body size={14} tint={color.sub} style={{ marginTop: 8, textAlign: 'center' }}>
            Test {draft.coin} on Solana’s devnet. No real money moves.
          </Body>
        </>
      }
    >
      {byHand && vault && (
        <View style={styles.hand}>
          <Title size={28} leading={1}>
            Send {sum} here
          </Title>
          <Body style={{ marginTop: 4 }}>
            From any Solana wallet that’s set to devnet. This address is only for this challenge.
          </Body>
          <Body weight="semi" selectable style={{ marginVertical: 10 }}>
            {vault.vault}
          </Body>
          <Button
            label={copied ? 'Address copied' : 'Copy the address'}
            onPress={async () => setCopied(await Clipboard.setStringAsync(vault.vault))}
          />
        </View>
      )}
      <View style={styles.slip}>
        <View style={{ height: 118, overflow: 'hidden', marginBottom: 12 }}>
          <Art>{categoryArt(draft.category)}</Art>
        </View>
        <Title size={32}>{draft.name}</Title>
        <Body>
          {draft.days} days.{joinDays ? ` Open to join for ${joinDays} days.` : ''}
        </Body>
        <View style={{ marginTop: 10 }}>
          <Line term="Photo must show">
            <Body style={styles.fact}>{capital(bareRule(draft.rule))}</Body>
          </Line>
          <Line term="Prize">
            <Body style={styles.fact}>
              {draft.spots === 1 ? '1 winner' : `${draft.spots} winners`}, {money(draft.prize, draft.coin)}{' '}
              each
            </Body>
          </Line>
          <Line term="You deposit" middle>
            <Title size={40} leading={1} heading={false} style={styles.fact}>
              {sum}
            </Title>
          </Line>
        </View>
      </View>

      <View style={{ marginTop: 14, marginBottom: 6, gap: 5 }}>
        <Why bold="It’s locked in the vault" rest="until the challenge ends." />
        <Why bold="Empty spots" rest="come back when joining closes." />
        <Why bold="Unwon prizes" rest="come back when it ends." />
      </View>
      {vault && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 14, marginTop: 14 }}>
          {!byHand && !busy && (
            <TextButton label="Send it from another wallet" onPress={() => setByHand(true)} />
          )}
          {!busy && <TextButton label="Cancel this challenge" onPress={cancel} />}
        </View>
      )}
    </Page>
  );
}

const Line = ({ term, middle, children }: { term: string; middle?: boolean; children: React.ReactNode }) => (
  <View accessible style={[styles.line, middle && { alignItems: 'center' }]}>
    <Body tint={color.sub} style={{ flexShrink: 0 }}>
      {term}
    </Body>
    {children}
  </View>
);

const Why = ({ bold, rest }: { bold: string; rest: string }) => (
  <Body>
    <Body weight="bold">{bold}</Body> {rest}
  </Body>
);

const styles = StyleSheet.create({
  slip: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 4, backgroundColor: color.white },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: color.line,
  },
  fact: { flexShrink: 1, textAlign: 'right' },
  hand: { marginBottom: 14, padding: 16, backgroundColor: color.amber },
});
