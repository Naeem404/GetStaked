import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { Button, Tick } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Page } from '@/components/kit/page';
import { SideSprockets } from '@/components/kit/sprockets';
import { SwitchRow } from '@/components/kit/switch-row';
import { Body } from '@/components/kit/text';
import { ruleProblem, useDraft } from '@/components/sponsor/draft';
import { color } from '@/constants/design';
import { categoryArt } from '@/lib/habits';
import { ruleParts } from '@/lib/sponsor';

export default function WhatPhoto() {
  const { typed, set } = useDraft();
  const [error, setError] = useState('');
  const [height, setHeight] = useState(300);
  const parts = ruleParts(typed.rule);

  const next = () => {
    const problem = ruleProblem(typed);
    setError(problem);
    if (!problem) router.push('/sponsor/new/prize');
  };

  return (
    <Page title="What must the photo show?" step={2} foot={<Button main label="Next" onPress={next} />}>
      <Field
        label="What must the photo show?"
        hideLabel
        multiline
        placeholder="Must show running shoes and a watch"
        placeholderTextColor={color.sub}
        maxLength={120}
        value={typed.rule}
        error={error}
        onChangeText={(rule) => {
          // The rule is one line of text, however it's typed.
          set({ rule: rule.replace(/\n/g, ' ') });
          setError('');
        }}
      />
      <View style={styles.film} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <SideSprockets height={height} />
        <View style={{ height: 168, overflow: 'hidden' }}>
          <Art>{categoryArt(typed.category)}</Art>
        </View>
        <Body size={15} tint={color.amber} style={{ marginTop: 9, marginBottom: 5 }}>
          The AI looks for
        </Body>
        <View style={{ gap: 6 }}>
          {(parts.length ? parts : ['Whatever you type above']).map((part, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.tick, !parts.length && { backgroundColor: color.dark }]}>
                {parts.length > 0 && <Tick size={14} />}
              </View>
              <Body size={17} weight="semi" tint={color.white} style={{ flex: 1 }}>
                {part}
              </Body>
            </View>
          ))}
        </View>
      </View>
      <SwitchRow
        title="Ask to use their photos"
        note="Players can say no. You only see photos from people who say yes."
        value={typed.askPhotos}
        onChange={(askPhotos) => set({ askPhotos })}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  film: {
    marginVertical: 8,
    marginHorizontal: -20,
    paddingTop: 16,
    paddingHorizontal: 34,
    paddingBottom: 14,
    backgroundColor: color.ink,
    overflow: 'hidden',
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: 5,
    backgroundColor: color.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
