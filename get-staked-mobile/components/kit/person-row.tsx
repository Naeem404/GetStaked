import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { color } from '@/constants/design';
import { Avatar } from './avatar';
import { Body } from './text';

interface Props {
  name: string;
  /** Whose first letter to show, when the row is called "You". */
  initialOf?: string | null;
  avatar: string | null;
  line?: string;
  /** The last row in a list has no line under it. */
  last?: boolean;
  /** Goes at the right-hand end. */
  children?: ReactNode;
}

export function PersonRow({ name, initialOf, avatar, line, last, children }: Props) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <Avatar name={initialOf || name} uri={avatar} size={48} />
      <View style={{ flex: 1 }}>
        <Body size={17} weight="bold" numberOfLines={1}>
          {name}
        </Body>
        {!!line && (
          <Body size={15} tint={color.sub}>
            {line}
          </Body>
        )}
      </View>
      {children}
    </View>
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
});
