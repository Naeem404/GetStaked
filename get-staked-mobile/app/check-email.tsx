import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { RunArt } from '@/components/drawings/run';
import { useDrawingId } from '@/components/drawings/use-drawing-id';
import { Ask, BackButton, Button } from '@/components/kit/buttons';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { explain } from '@/lib/auth-form';

export default function CheckEmail() {
  const { lift, bottom } = useFrame();
  const { user, retrySignUp } = useAuth();
  const { email, for: reason } = useLocalSearchParams<{ email: string; for: 'signup' | 'password' }>();
  const signingUp = reason !== 'password';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // The link can log them in while this screen is open.
  useEffect(() => {
    if (user && signingUp) router.dismissTo('/');
  }, [user, signingUp]);

  async function carryOn() {
    setError('');
    setBusy(true);
    const { error: failed } = await retrySignUp();
    setBusy(false);
    if (failed) setError(explain(failed));
    else router.dismissTo('/');
  }

  return (
    <ScrollView
      style={{ backgroundColor: color.peach }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 112 + lift,
        paddingBottom: bottom,
      }}
    >
      <StatusBar style="dark" />
      <BackButton top={22 + lift} light />
      <Envelope />
      <Title size={48}>Check your email.</Title>
      <Body size={17} style={{ marginTop: 6, marginBottom: 14 }}>
        {signingUp ? 'Tap the link we sent to ' : 'If there’s an account for '}
        <Body size={17} weight="bold">
          {email}
        </Body>
        {signingUp ? ' and day 1 begins.' : ', your link is on its way.'}
      </Body>
      {!!error && (
        <Body
          weight="semi"
          tint={color.error}
          accessibilityLiveRegion="polite"
          role="alert"
          style={{ marginBottom: 8 }}
        >
          {error}
        </Body>
      )}
      <Button
        main
        busy={busy}
        label={signingUp ? 'I’ve tapped the link' : 'Back to log in'}
        onPress={signingUp ? carryOn : () => router.dismissTo('/login')}
        style={{ marginTop: 6 }}
      />
      <Ask text="Wrong address?" label="Change it" onPress={() => router.back()} />
    </ScrollView>
  );
}

function Envelope() {
  const id = useDrawingId();
  return (
    <View
      style={{ marginTop: 20, marginBottom: 26, alignItems: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Svg width={260} height={(260 * 220) / 300} viewBox="0 0 300 220">
        <Defs>
          <ClipPath id={id}>
            <Rect x={12} y={12} width={156} height={112} />
          </ClipPath>
        </Defs>
        <Path d="M20 70L150 10L280 70V210H20Z" fill={color.redDeep} />
        <G transform="translate(60 22)">
          <Rect width={180} height={150} fill={color.white} />
          <G clipPath={`url(#${id})`}>
            <G transform="translate(11.86 -1.02) scale(0.4341)">
              <RunArt />
            </G>
          </G>
        </G>
        <Path d="M20 70L150 150L280 70V210H20Z" fill={color.pencil} />
        <Path d="M20 210L122 132L150 150L178 132L280 210Z" fill="#FF8087" />
      </Svg>
    </View>
  );
}
