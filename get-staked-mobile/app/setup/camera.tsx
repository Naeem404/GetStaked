import { useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Button } from '@/components/kit/buttons';
import { SetupScreen } from '@/components/kit/setup-screen';
import { SwitchRow } from '@/components/kit/switch-row';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { setReminder } from '@/lib/reminders';
import { finishSetup } from '@/lib/setup';
import { useChoices } from './_layout';

export default function CameraAccess() {
  const { user, refreshProfile } = useAuth();
  const { habits, coach } = useChoices();
  const [, askForCamera] = useCameraPermissions();
  const [remind, setRemind] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function finish() {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      // A "no" is fine: the camera screen explains how to turn it on later.
      await askForCamera().catch(() => {});
      await setReminder(remind).catch(() => {});
      await finishSetup(
        user.id,
        habits.map((h) => h.id),
        coach,
      );
      await refreshProfile();
      router.replace('/home');
    } catch (err) {
      console.warn('Setup did not finish:', err);
      setError('We couldn’t save your choices. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <SetupScreen
      back
      title="Last thing: your camera."
      lead="You’ll use it once a day to prove it."
      art={<Lens />}
      foot={
        <>
          {!!error && (
            <Body weight="semi" tint={color.error} role="alert" accessibilityLiveRegion="polite">
              {error}
            </Body>
          )}
          <Button
            main
            busy={busy}
            label={busy ? 'Getting day 1 ready…' : 'Turn on the camera'}
            onPress={finish}
          />
        </>
      }
    >
      <SwitchRow
        title="Remind me at 6pm"
        note="Only if today’s square is still dark"
        value={remind}
        onChange={setRemind}
      />
    </SetupScreen>
  );
}

function Lens() {
  return (
    <View
      style={{ aspectRatio: 350 / 250, marginBottom: 26 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Svg width="100%" height="100%" viewBox="0 0 350 250">
        <Rect width={350} height={250} fill={color.ink} />
        {Array.from({ length: 12 }, (_, i) => (
          <Path
            key={i}
            d={`M${10 + 29 * i} 10h15v13h-15zM${10 + 29 * i} 227h15v13h-15z`}
            fill={color.paper}
          />
        ))}
        <Rect x={40} y={36} width={270} height={178} fill="#9CCDEB" />
        <Circle cx={175} cy={125} r={74} fill="#2B3250" />
        <Circle cx={175} cy={125} r={56} fill={color.sub} />
        <Circle cx={175} cy={125} r={40} fill={color.ink} />
        <Circle cx={175} cy={125} r={24} fill="#78B4DB" />
        <Circle cx={163} cy={112} r={9} fill={color.white} />
        <Path
          d="M56 74V52H78M294 74V52H272M56 176V198H78M294 176V198H272"
          fill="none"
          stroke={color.white}
          strokeWidth={6}
        />
      </Svg>
    </View>
  );
}
