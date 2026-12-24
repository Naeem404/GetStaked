import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Label, Page } from '@/components/kit/page';
import { Segments } from '@/components/kit/segments';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { prizeOf, prizeProblem, spotsOf, spotsProblem, useDraft } from '@/components/sponsor/draft';
import { color } from '@/constants/design';
import { plain } from '@/lib/wallet';

const ACROSS = 25;
const GAP = 3;

export default function PutUpPrize() {
  const { typed, set } = useDraft();
  const { width } = useFrame();
  const [errors, setErrors] = useState({ prize: '', spots: '' });
  const spots = Math.min(200, spotsOf(typed));
  const square = (width - 40 - GAP * (ACROSS - 1)) / ACROSS;

  const step = (by: number) => {
    set({ spots: String(Math.min(200, Math.max(1, spotsOf(typed) + by))) });
    setErrors((all) => ({ ...all, spots: '' }));
  };
  const next = () => {
    const problems = { prize: prizeProblem(typed), spots: spotsProblem(typed) };
    setErrors(problems);
    if (!problems.prize && !problems.spots) router.push('/sponsor/new/fund');
  };

  return (
    <Page
      title="Put up the prize."
      back={color.amber}
      step={3}
      foot={<Button main label="Next" onPress={next} />}
    >
      <Field
        label="Each winner gets"
        value={typed.prize}
        error={errors.prize}
        maxLength={12}
        inputMode="decimal"
        onChangeText={(prize) => {
          set({ prize });
          setErrors((all) => ({ ...all, prize: '' }));
        }}
        after={
          <Segments
            label="Paid in"
            value={typed.coin}
            options={[
              { value: 'SOL', label: 'SOL' },
              { value: 'USDC', label: 'USDC' },
            ]}
            onChange={(coin) => {
              set({ coin });
              setErrors((all) => ({ ...all, prize: '' }));
            }}
            style={{ width: 156, borderLeftWidth: 0, backgroundColor: color.white }}
          />
        }
      />
      <Field
        label="Max winners"
        value={typed.spots}
        error={errors.spots}
        maxLength={3}
        inputMode="numeric"
        style={{ textAlign: 'center', borderLeftWidth: 0, borderRightWidth: 0 }}
        onChangeText={(text) => {
          set({ spots: text.replace(/\D/g, '') });
          setErrors((all) => ({ ...all, spots: '' }));
        }}
        before={<Step sign="−" says="5 fewer" onPress={() => step(-5)} />}
        after={<Step sign="+" says="5 more" onPress={() => step(5)} />}
      />
      <Body size={15} style={{ marginTop: -5 }}>
        Also how many can join, so nobody finishes and misses out.
      </Body>

      <Label>People can join for</Label>
      <Segments
        label="People can join for"
        value={typed.joinDays}
        options={[3, 7, 14].map((days) => ({ value: days, label: `${days} days` }))}
        onChange={(joinDays) => set({ joinDays })}
        style={{ backgroundColor: color.white }}
      />

      <View accessible style={{ marginTop: 20 }}>
        <Body>You put in</Body>
        <Title
          size={92}
          leading={1}
          heading={false}
          adjustsFontSizeToFit
          numberOfLines={1}
          style={styles.sum}
        >
          {`${plain(prizeOf(typed) * spots)} `}
          <Title size={44} heading={false}>
            {typed.coin}
          </Title>
        </Title>
      </View>
      <View
        style={styles.squares}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: spots }, (_, i) => (
          <View
            key={i}
            style={{ width: square, height: square, borderRadius: 3, backgroundColor: color.ink }}
          />
        ))}
      </View>
    </Page>
  );
}

const Step = ({ sign, says, onPress }: { sign: string; says: string; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={says} onPress={onPress} style={styles.step}>
    <Body size={26} weight="semi" maxFontSizeMultiplier={1.2}>
      {sign}
    </Body>
  </Pressable>
);

const styles = StyleSheet.create({
  sum: { marginVertical: -6 },
  squares: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginTop: 10, marginRight: -1 },
  step: {
    width: 54,
    height: 50,
    borderWidth: 2,
    borderColor: color.ink,
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
