import * as Clipboard from 'expo-clipboard';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Problem } from '@/components/kit/note';
import { Page, Section } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { canConnect, usePhantomWallet, type Account } from '@/components/wallet/phantom';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { addressProblem } from '@/lib/wallet';

const NOT_SAVED = 'We couldn’t save that. Check your connection and try again.';

/** Where rewards are sent. Only the public address is ever saved. */
export default function Wallet() {
  const { user, profile, updateProfile } = useAuth();
  const phantom = usePhantomWallet();
  const [busy, setBusy] = useState<Account | 'typed' | 'off' | null>(null);
  const [error, setError] = useState('');
  const [typed, setTyped] = useState('');
  const [typedError, setTypedError] = useState('');
  const [copied, setCopied] = useState(false);
  const address = profile?.wallet_address;

  if (!user) return <Redirect href="/" />;

  const save = async (next: string | null) => {
    const { error: failed } = await updateProfile({ wallet_address: next });
    if (failed) setError(NOT_SAVED);
  };

  const connect = async (account: Account) => {
    setBusy(account);
    setError('');
    try {
      await save(await phantom.connect(account));
    } catch (err) {
      console.warn('Phantom did not connect:', err);
      setError('Phantom didn’t connect. Try again.');
    }
    setBusy(null);
  };

  const saveTyped = async () => {
    const next = typed.trim();
    const problem = addressProblem(next);
    setTypedError(problem);
    if (problem) return;
    setBusy('typed');
    setError('');
    await save(next);
    setBusy(null);
  };

  const disconnect = async () => {
    setBusy('off');
    setError('');
    await phantom.disconnect().catch(() => {});
    await save(null);
    setTyped('');
    setCopied(false);
    setBusy(null);
  };

  return (
    <Page title="Your wallet" lead="Only needed to receive a reward. It’s free, and you never pay into it.">
      {address ? (
        <>
          <View style={{ padding: 16, backgroundColor: color.white }}>
            <Body size={15} tint={color.sub}>
              Rewards are sent to
            </Body>
            <Body size={18} weight="semi" selectable>
              {address}
            </Body>
          </View>
          <Button
            label={copied ? 'Address copied' : 'Copy address'}
            onPress={async () => setCopied(await Clipboard.setStringAsync(address))}
            style={{ marginTop: 18, marginBottom: 10 }}
          />
          <Button label="Disconnect" busy={busy === 'off'} onPress={disconnect} />
          <View style={{ height: 10 }} />
          <Problem>{error}</Problem>
        </>
      ) : (
        <>
          <Problem>{error}</Problem>
          {canConnect ? (
            <View style={{ gap: 10 }}>
              <Button
                main
                label="Connect with Google"
                busy={busy === 'google'}
                disabled={!!busy}
                onPress={() => connect('google')}
              />
              <Button
                label="Connect with Apple"
                busy={busy === 'apple'}
                disabled={!!busy}
                onPress={() => connect('apple')}
              />
              <Body size={15} tint={color.sub}>
                Phantom opens to finish connecting, and makes you a wallet if you haven’t got one.
              </Body>
            </View>
          ) : (
            <Body tint={color.sub}>
              Phantom connects in the app on your phone. Here you can paste an address.
            </Body>
          )}
          <Section>Already have a wallet?</Section>
          <View style={{ height: 6 }} />
          <Field
            label="Solana address"
            value={typed}
            error={typedError}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            onChangeText={(text) => {
              setTyped(text);
              setTypedError('');
            }}
          />
          <Button
            label="Use this address"
            busy={busy === 'typed'}
            disabled={!!busy}
            onPress={saveTyped}
            style={{ marginTop: 6 }}
          />
        </>
      )}
      <Body size={15} tint={color.sub} style={{ marginTop: 18 }}>
        Rewards are test SOL for now, with no real value. We’ll never ask for your secret phrase.
      </Body>
    </Page>
  );
}
