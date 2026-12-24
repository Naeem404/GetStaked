import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { color } from '@/constants/design';
import { Body } from './text';

interface Props<T> {
  /** Said by screen readers before the choices. */
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (next: T) => void;
  style?: StyleProp<ViewStyle>;
}

/** A few short choices side by side, with the chosen one filled in. */
export function Segments<T extends string | number>({ label, value, options, onChange, style }: Props<T>) {
  return (
    <View style={[styles.row, style]} role="radiogroup" accessibilityLabel={label}>
      {options.map((one) => {
        const on = one.value === value;
        return (
          <Pressable
            key={one.value}
            accessibilityRole="radio"
            aria-checked={on}
            onPress={() => onChange(one.value)}
            style={[styles.one, on && { backgroundColor: color.ink }]}
          >
            <Body weight="semi" tint={on ? color.white : color.ink} maxFontSizeMultiplier={1.2}>
              {one.label}
            </Body>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderWidth: 2, borderColor: color.ink },
  one: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
});
