import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/kit/buttons';
import { Radio } from '@/components/kit/radio';
import { SetupScreen } from '@/components/kit/setup-screen';
import { Body, Title } from '@/components/kit/text';
import { color } from '@/constants/design';
import type { Coach } from '@/lib/setup';
import { useChoices } from './_layout';

const COACHES: { id: Coach; name: string; says: string; back: string; tint: string }[] = [
  {
    id: 'drill_sergeant',
    name: 'Drill Sergeant',
    says: '“I haven’t seen your proof. Move.”',
    back: color.redDeep,
    tint: color.white,
  },
  { id: 'hype_beast', name: 'Hype Beast', says: '“Day one! Let’s GO!”', back: color.amber, tint: color.ink },
  {
    id: 'gentle_guide',
    name: 'Gentle Guide',
    says: '“One small step tonight.”',
    back: color.teal,
    tint: color.white,
  },
];

export default function PickCoach() {
  const { coach, setCoach } = useChoices();
  return (
    <SetupScreen
      back
      title="Who should keep you going?"
      lead="Your AI coach talks out loud. Change it any time."
      foot={<Button main label="Continue" onPress={() => router.push('/setup/camera')} />}
    >
      <View accessibilityRole="radiogroup" accessibilityLabel="Coach voice" style={{ gap: 12 }}>
        {COACHES.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="radio"
            aria-checked={coach === c.id}
            accessibilityLabel={`${c.name}. ${c.says}`}
            onPress={() => setCoach(c.id)}
            style={[styles.card, { backgroundColor: c.back }]}
          >
            <Radio on={coach === c.id} />
            <View style={{ flex: 1 }}>
              <Title size={34} leading={1} heading={false} tint={c.tint} style={{ marginBottom: 5 }}>
                {c.name}
              </Title>
              <Body size={18} tint={c.tint}>
                {c.says}
              </Body>
            </View>
          </Pressable>
        ))}
      </View>
    </SetupScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 118,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
});
