import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { Button } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Label, Page } from '@/components/kit/page';
import { Segments } from '@/components/kit/segments';
import { Body } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { nameProblem, useDraft } from '@/components/sponsor/draft';
import { color } from '@/constants/design';
import { CATEGORIES } from '@/lib/habits';

const LENGTHS = [7, 14, 21, 30];

export default function WhatChallenge() {
  const { typed, set } = useDraft();
  const { width } = useFrame();
  const [error, setError] = useState('');
  const each = Math.floor((width - 40 - 22) / 3);

  const next = () => {
    const problem = nameProblem(typed);
    setError(problem);
    if (!problem) router.push('/sponsor/new/photo');
  };

  return (
    <Page
      title="What’s the challenge?"
      back={color.peach}
      step={1}
      foot={<Button main label="Next" onPress={next} />}
    >
      <Field
        label="Name"
        placeholder="Run Before Work"
        placeholderTextColor={color.sub}
        maxLength={28}
        value={typed.name}
        error={error}
        onChangeText={(name) => {
          set({ name });
          setError('');
        }}
      />
      <Label>Category</Label>
      <View style={styles.cats} role="radiogroup" accessibilityLabel="Category">
        {CATEGORIES.map((one) => (
          <Pressable
            key={one.key}
            accessibilityRole="radio"
            aria-checked={typed.category === one.key}
            onPress={() => set({ category: one.key })}
            style={{ width: each }}
          >
            <View style={{ height: 80, overflow: 'hidden' }}>
              <Art>{one.art}</Art>
            </View>
            {typed.category === one.key && <View style={styles.ring} />}
            <Body size={15} weight="semi" style={{ marginTop: 4 }}>
              {one.name}
            </Body>
          </Pressable>
        ))}
      </View>
      <Label>How long?</Label>
      <Segments
        label="How long"
        value={typed.days}
        options={LENGTHS.map((days) => ({ value: days, label: `${days} days` }))}
        onChange={(days) => set({ days })}
        style={{ backgroundColor: color.white }}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  cats: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 11, rowGap: 12 },
  ring: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    height: 88,
    borderWidth: 4,
    borderColor: color.green,
  },
});
