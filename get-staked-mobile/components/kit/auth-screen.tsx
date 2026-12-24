import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { color } from '@/constants/design';
import { BackButton } from './buttons';
import { Body, Title } from './text';
import { useFrame } from './use-frame';

interface Props {
  tint: 'peach' | 'sky';
  title: string;
  lead: ReactNode;
  /** The film across the top, on the screens that have one. */
  film?: ReactNode;
  children: ReactNode;
}

/** The layout every sign up and log in screen shares. */
export function AuthScreen({ tint, title, lead, film, children }: Props) {
  const { width, bottom, lift } = useFrame();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color[tint] }}>
      <StatusBar style={film ? 'light' : 'dark'} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <BackButton top={22 + lift} light />
        {film}
        <View
          style={[
            styles.form,
            { width, paddingTop: film ? 20 : 112 + lift, paddingBottom: Math.max(24, bottom) },
          ]}
        >
          <Title size={48}>{title}</Title>
          <Body size={17} style={{ marginTop: 6, marginBottom: 14 }}>
            {lead}
          </Body>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({ form: { paddingHorizontal: 20 } });
