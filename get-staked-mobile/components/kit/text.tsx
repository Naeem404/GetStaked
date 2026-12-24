import { Platform, Text as RNText, type TextProps } from 'react-native';
import { color, font } from '@/constants/design';

type Weight = 'body' | 'medium' | 'semi' | 'bold';

interface BodyProps extends TextProps {
  size?: number;
  weight?: Weight;
  tint?: string;
}

/** Running text. */
export function Body({ size = 16, weight = 'body', tint = color.ink, style, ...rest }: BodyProps) {
  return (
    <RNText
      style={[{ fontFamily: font[weight], fontSize: size, lineHeight: size * 1.35, color: tint }, style]}
      {...rest}
    />
  );
}

interface TitleProps extends TextProps {
  size: number;
  tint?: string;
  /** Line height as a share of the size. */
  leading?: number;
  /** Set to false for a big number or label that isn't a heading. */
  heading?: boolean;
}

// Keeps two-line titles from leaving one word on its own.
const balanced = Platform.OS === 'web' ? ({ textWrap: 'balance' } as object) : null;

/** The tall condensed type. */
export function Title({
  size,
  tint = color.ink,
  leading = 0.95,
  heading = true,
  style,
  ...rest
}: TitleProps) {
  return (
    <RNText
      accessibilityRole={heading ? 'header' : undefined}
      maxFontSizeMultiplier={1.3}
      textBreakStrategy="balanced"
      style={[
        { fontFamily: font.head, fontSize: size, lineHeight: size * leading, color: tint },
        balanced,
        style,
      ]}
      {...rest}
    />
  );
}
