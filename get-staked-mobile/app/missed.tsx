import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/kit/buttons';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { addDays } from '@/lib/days';
import { useToday } from '@/lib/today';

/** Shown once, the day after a streak ends. */
export default function Missed() {
  const { data } = useToday();
  const { bottom, contentTop } = useFrame();
  const proven = data?.proven ?? 0;

  return (
    <ScrollView
      style={{ backgroundColor: color.ink }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: contentTop,
        paddingBottom: bottom,
      }}
    >
      <StatusBar style="light" />
      <View
        style={styles.week}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {data &&
          Array.from({ length: 7 }, (_, i) => {
            const shots = data.counts[addDays(data.day, i - 7)] ?? 0;
            return (
              <View key={i} style={[styles.slot, i === 6 && { borderColor: color.white }]}>
                <View
                  style={[
                    styles.square,
                    { backgroundColor: shots > 1 ? color.greenLight : shots ? color.green : color.dark },
                  ]}
                />
              </View>
            );
          })}
      </View>
      <Title size={62} tint={color.white}>
        Yesterday stayed dark.
      </Title>
      <Body size={19} tint="#C9D1E6" style={{ marginTop: 8, marginBottom: 18 }}>
        Your streak is back to 0.{' '}
        {proven === 1 ? 'The day you’ve proved still counts' : `The ${proven} days you’ve proved still count`}
        , and you haven’t lost any money.
      </Body>
      <View style={{ marginTop: 'auto', paddingTop: 16 }}>
        <Button
          main
          label="Start again today"
          onPress={() => router.dismissTo({ pathname: '/home', params: { tab: 'camera' } })}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 1, marginTop: 87, marginBottom: 31, marginHorizontal: -3 },
  slot: { flex: 1, height: 50, borderWidth: 3, borderColor: 'transparent', borderRadius: 12 },
  square: { flex: 1, borderRadius: 9 },
});
