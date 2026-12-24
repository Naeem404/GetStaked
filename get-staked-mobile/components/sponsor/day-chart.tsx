import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Section } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';

const HEIGHT = 130;
const GAP = 3;

/** How many photos were approved on each day so far, with room left for the days to come. */
export function DayChart({ byDay, days, width }: { byDay: number[]; days: number; width: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const peak = Math.max(...byDay, 1);
  const each = (width - GAP * (days - 1)) / days;
  const last = byDay.length - 1;
  const photos = (n: number) => (n === 1 ? '1 photo' : `${n} photos`);
  const middle = picked === null ? 0 : picked * (each + GAP) + each / 2;

  return (
    <>
      <Section>Photos approved each day</Section>
      <View
        style={styles.chart}
        accessible
        accessibilityLabel={`Day 1, ${photos(byDay[0])}. Day ${last + 1}, ${photos(byDay[last])}.`}
      >
        {byDay.map((n, i) => (
          <Pressable
            key={i}
            accessible={false}
            tabIndex={-1}
            onPressIn={() => setPicked(i)}
            onPressOut={() => setPicked(null)}
            onHoverIn={() => setPicked(i)}
            onHoverOut={() => setPicked(null)}
            style={{ width: each, height: '100%', justifyContent: 'flex-end' }}
          >
            <View
              style={[
                styles.bar,
                {
                  height: (n / peak) * HEIGHT,
                  backgroundColor: picked === i ? color.greenDeep : color.green,
                },
              ]}
            />
          </Pressable>
        ))}
        {[...new Set([0, last])].map((i) => (
          <Body
            key={i}
            size={14}
            weight="bold"
            style={[
              styles.mark,
              { left: i * (each + GAP) + each / 2 - 24, bottom: (byDay[i] / peak) * HEIGHT + 2 },
            ]}
          >
            {byDay[i]}
          </Body>
        ))}
        {picked !== null && (
          <View
            pointerEvents="none"
            style={[styles.tip, { left: Math.min(width - 116, Math.max(0, middle - 58)) }]}
          >
            <Body size={14} tint={color.white} numberOfLines={1}>
              Day {picked + 1}: {photos(byDay[picked])}
            </Body>
          </View>
        )}
      </View>
      <View style={styles.axis}>
        <Body size={14} tint={color.sub}>
          Day 1
        </Body>
        <Body size={14} tint={color.sub}>
          Day {days}
        </Body>
      </View>
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={styles.more}
      >
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}>
          <Svg width={9} height={11}>
            <Path d="M0 0L9 5.5L0 11Z" fill={color.ink} />
          </Svg>
        </View>
        <Body weight="semi" style={{ textDecorationLine: 'underline' }}>
          See the numbers
        </Body>
      </Pressable>
      {open && (
        <View style={{ marginTop: 4 }}>
          <Line day="Day" count="Photos approved" bold />
          {byDay.map((n, i) => (
            <Line key={i} day={String(i + 1)} count={String(n)} />
          ))}
        </View>
      )}
    </>
  );
}

const Line = ({ day, count, bold }: { day: string; count: string; bold?: boolean }) => (
  <View accessible style={styles.line}>
    <Body weight={bold ? 'bold' : 'body'} style={{ width: 62 }}>
      {day}
    </Body>
    <Body weight={bold ? 'bold' : 'body'}>{count}</Body>
  </View>
);

const styles = StyleSheet.create({
  chart: {
    height: HEIGHT + 2,
    marginTop: 34,
    flexDirection: 'row',
    gap: GAP,
    borderBottomWidth: 2,
    borderBottomColor: color.ink,
  },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  mark: { position: 'absolute', width: 48, textAlign: 'center' },
  tip: {
    position: 'absolute',
    bottom: HEIGHT + 4,
    width: 116,
    paddingVertical: 5,
    alignItems: 'center',
    backgroundColor: color.ink,
  },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  more: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, minHeight: 44 },
  line: { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: color.line },
});
