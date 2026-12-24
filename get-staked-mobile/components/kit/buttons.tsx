import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { color, font } from '@/constants/design';
import { Body } from './text';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** The red one: the main thing to do on a screen. */
  main?: boolean;
  busy?: boolean;
  disabled?: boolean;
  /** Only as wide as its words, to sit in a row. */
  small?: boolean;
  /** White, for a dark background. */
  light?: boolean;
  /** Said by screen readers in place of the label. */
  says?: string;
  style?: StyleProp<ViewStyle>;
}

/** A full-width button, unless it's small. */
export function Button({ label, onPress, main, busy, disabled, small, light, says, style }: ButtonProps) {
  const tint = main || light ? color.white : color.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={says}
      aria-disabled={!!(disabled || busy)}
      aria-busy={!!busy}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.small,
        main ? { backgroundColor: color.red, borderColor: color.red } : { borderColor: tint },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {busy && <ActivityIndicator color={tint} size="small" />}
      <Body weight="bold" tint={tint} style={{ textAlign: 'center' }}>
        {label}
      </Body>
    </Pressable>
  );
}

/** What a small button turns into once it's been used. */
export function Done({ label, tint, style }: { label: string; tint?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.done, style]} accessibilityLiveRegion="polite">
      <Body weight="bold" tint={tint}>
        {label}
      </Body>
    </View>
  );
}

/** Underlined text that does something. */
export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
    >
      <Body weight="semi" style={{ textDecorationLine: 'underline' }}>
        {label}
      </Body>
    </Pressable>
  );
}

/** Back a screen, or to the start when this one was opened from a link. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function BackButton({ top, light, onPress }: { top: number; light?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={onPress ?? goBack}
      style={[styles.back, { top, backgroundColor: light ? color.white : color.ink }]}
    >
      <Icon color={light ? color.ink : color.white}>
        <Path d="M17 5l-9 9 9 9" />
      </Icon>
    </Pressable>
  );
}

/** The line icons, on a 28 x 28 canvas. */
export function Icon({
  size = 28,
  weight = 2.2,
  color: stroke,
  children,
}: {
  size?: number;
  weight?: number;
  color: string;
  children: ReactNode;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      stroke={stroke}
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </Svg>
  );
}

export function Tick({ size = 20 }: { size?: number }) {
  return (
    <Icon size={size} weight={4} color={color.white}>
      <Path d="M5 15l6 6L23 8" />
    </Icon>
  );
}

/** A line of text with an underlined button after it. */
export function Ask({ text, label, onPress }: { text: string; label: string; onPress: () => void }) {
  return (
    <View style={styles.ask}>
      <Body style={{ fontFamily: font.body }}>{text} </Body>
      <TextButton label={label} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: 44, paddingVertical: 4 },
  done: { minHeight: 44, justifyContent: 'center' },
  back: {
    position: 'absolute',
    left: 14,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  ask: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 14 },
});
