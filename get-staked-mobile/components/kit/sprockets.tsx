import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { color } from '@/constants/design';

/** The row of holes along the edge of a strip of film. */
export const Sprockets = memo(function Sprockets({
  width,
  hole,
  gap,
  height,
  top,
}: {
  width: number;
  hole: number;
  gap: number;
  height: number;
  top: number;
}) {
  const count = Math.ceil(width / (hole + gap));
  return (
    <View style={[styles.row, { top, height, gap }]} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: hole, height, backgroundColor: color.paper }} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', overflow: 'hidden' },
  side: { position: 'absolute', top: 0, width: 16, gap: 16, overflow: 'hidden' },
  hole: { width: 16, height: 13, backgroundColor: color.paper },
});

/** The same holes down both sides of an upright strip. Its parent sets the width. */
export const SideSprockets = memo(function SideSprockets({ height }: { height: number }) {
  const holes = Array.from({ length: Math.ceil(height / 29) }, (_, i) => (
    <View key={i} style={styles.hole} />
  ));
  return (
    <>
      <View style={[styles.side, { left: 9, height }]} pointerEvents="none">
        {holes}
      </View>
      <View style={[styles.side, { right: 9, height }]} pointerEvents="none">
        {holes}
      </View>
    </>
  );
});
