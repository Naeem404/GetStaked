import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { color } from '@/constants/design';
import { Body } from './text';

interface Props {
  title: string;
  note?: string;
  /** Goes before the title. */
  picture?: ReactNode;
  /** The last row in a list has no line under it. */
  last?: boolean;
  /** Said by screen readers in place of the title. */
  says?: string;
  value: boolean;
  onChange: (next: boolean) => void;
}

/** A setting with a switch. The whole row can be tapped. */
export function SwitchRow({ title, note, picture, last, says, value, onChange }: Props) {
  const still = useReducedMotion();
  const at = useSharedValue(value ? 22 : 0);
  useEffect(() => {
    at.set(withTiming(value ? 22 : 0, { duration: still ? 0 : 200 }));
  }, [value, still, at]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: at.get() }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={value}
      accessibilityLabel={says ?? title}
      accessibilityHint={note}
      onPress={() => onChange(!value)}
      style={[styles.row, last && { borderBottomWidth: 0 }]}
    >
      {picture}
      <View style={{ flex: 1 }}>
        <Body size={17} weight="bold">
          {title}
        </Body>
        {note && (
          <Body size={15} tint={color.sub}>
            {note}
          </Body>
        )}
      </View>
      <View style={[styles.track, { backgroundColor: value ? color.greenDeep : '#7C88AB' }]}>
        <Animated.View style={[styles.knob, knob]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
  track: { width: 54, height: 32, borderRadius: 16, padding: 4 },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.white },
});
