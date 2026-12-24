import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { color } from '@/constants/design';
import { BackButton } from './buttons';
import { Body, Title } from './text';
import { useFrame } from './use-frame';

interface Props {
  title: string;
  lead?: string;
  children?: ReactNode;
  /** Stays at the bottom while the rest scrolls. */
  foot?: ReactNode;
  back?: string;
  /** White type, for a dark background. */
  dark?: boolean;
  /** Which of the four steps this is. */
  step?: number;
}

const Steps = ({ at, top }: { at: number; top: number }) => (
  <View accessible accessibilityLabel={`Step ${at} of 4`} style={[styles.steps, { top }]}>
    {[1, 2, 3, 4].map((n) => (
      <View key={n} style={[styles.step, n <= at && { backgroundColor: color.green }]} />
    ))}
  </View>
);

/** A screen opened from one of the tabs. */
export function Page({ title, lead, children, foot, back = color.paper, dark, step }: Props) {
  const { contentTop, backTop, bottom } = useFrame();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: back }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: contentTop,
          paddingHorizontal: 20,
          paddingBottom: foot ? 16 : bottom,
        }}
      >
        <BackButton top={backTop} light={dark} />
        {!!step && <Steps at={step} top={backTop + 14} />}
        <Title size={50} tint={dark ? color.white : color.ink}>
          {title}
        </Title>
        {lead ? (
          <Body size={17} tint={dark ? '#C9D1E6' : color.sub} style={{ marginTop: 8, marginBottom: 18 }}>
            {lead}
          </Body>
        ) : (
          <View style={{ height: 14 }} />
        )}
        {children}
      </ScrollView>
      {foot && <View style={{ paddingTop: 14, paddingHorizontal: 20, paddingBottom: bottom }}>{foot}</View>}
    </KeyboardAvoidingView>
  );
}

/** The heading over a list. */
export const Section = ({ children }: { children: string }) => (
  <Title size={28} leading={1} style={{ marginTop: 26, marginBottom: 6 }}>
    {children}
  </Title>
);

/** The smaller heading over a choice in a form. */
export const Label = ({ children }: { children: string }) => (
  <Body weight="semi" accessibilityRole="header" style={{ marginTop: 20, marginBottom: 8 }}>
    {children}
  </Body>
);

const styles = StyleSheet.create({
  steps: { position: 'absolute', right: 20, flexDirection: 'row', gap: 6 },
  step: { width: 20, height: 20, borderRadius: 5, borderWidth: 2, borderColor: color.ink },
});
