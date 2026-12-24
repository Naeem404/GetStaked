import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { color } from '@/constants/design';
import { Body, Title } from './text';

interface Props {
  picture: ReactNode;
  title: string;
  line: string;
  error?: string;
  /** The two answers. Leave out once it's answered. */
  children?: ReactNode;
}

/** A white card that needs an answer from you. */
export function AskCard({ picture, title, line, error, children }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.picture}>{picture}</View>
      <View style={{ flex: 1 }}>
        <Title size={28} leading={1}>
          {title}
        </Title>
        <Body tint={color.sub} style={styles.line} accessibilityLiveRegion="polite">
          {line}
        </Body>
        {!!error && (
          <Body size={15} weight="semi" tint={color.error} role="alert" style={{ marginBottom: 8 }}>
            {error}
          </Body>
        )}
        {children && <View style={styles.two}>{children}</View>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 14, marginTop: 16, padding: 14, backgroundColor: color.white },
  picture: { width: 104, height: 138, overflow: 'hidden', backgroundColor: color.dark },
  line: { marginTop: 6, marginBottom: 12 },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
