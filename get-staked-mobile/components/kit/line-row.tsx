import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { Path } from 'react-native-svg';
import { color } from '@/constants/design';
import { Icon } from './buttons';
import { Body } from './text';

interface Props extends Pick<PressableProps, 'accessibilityRole' | 'aria-checked'> {
  title: string;
  line?: string;
  /** Goes before the title. */
  picture?: ReactNode;
  /** Goes at the right-hand end. A row that opens something gets an arrow there. */
  end?: ReactNode;
  onPress?: () => void;
}

/** A line in a list: a title, a few words under it, and maybe somewhere to go. */
export function LineRow({
  title,
  line,
  picture,
  end,
  onPress,
  accessibilityRole = 'button',
  ...rest
}: Props) {
  const inside = (
    <>
      {picture}
      <View style={{ flex: 1 }}>
        <Body size={17} weight="bold">
          {title}
        </Body>
        {!!line && (
          <Body size={15} tint={color.sub}>
            {line}
          </Body>
        )}
      </View>
      {end ?? (onPress && <Chevron />)}
    </>
  );
  if (!onPress) return <View style={styles.row}>{inside}</View>;
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      {...rest}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
    >
      {inside}
    </Pressable>
  );
}

const Chevron = () => (
  <Icon size={22} color={color.sub}>
    <Path d="M11 6l8 8-8 8" />
  </Icon>
);

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: color.line,
  },
});
