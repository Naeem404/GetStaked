import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Art } from '@/components/kit/art';
import { Button, Tick } from '@/components/kit/buttons';
import { SetupScreen } from '@/components/kit/setup-screen';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { color } from '@/constants/design';
import { habitArt, habitLine } from '@/lib/habits';
import { loadStarterHabits, type HabitPool } from '@/lib/setup';
import { useChoices } from './_layout';

export default function PickHabits() {
  const { habits, setHabits } = useChoices();
  const { width } = useFrame();
  const card = (width - 40 - 14) / 2;
  const [pools, setPools] = useState<HabitPool[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    loadStarterHabits()
      .then(setPools)
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const picked = (pool: HabitPool) => habits.some((h) => h.id === pool.id);
  const toggle = (pool: HabitPool) =>
    setHabits(picked(pool) ? habits.filter((h) => h.id !== pool.id) : [...habits, pool]);
  const label = !habits.length
    ? 'Pick at least one'
    : habits.length === 1
      ? `Start with ${habits[0].name}`
      : `Start with ${habits.length} habits`;
  const none = pools?.length === 0;

  return (
    <SetupScreen
      title="What will you show up for?"
      lead="Pick one to start. You can add more later."
      foot={
        failed ? (
          <Button main label="Try again" onPress={load} />
        ) : (
          <Button
            main
            label={none ? 'Continue' : label}
            onPress={() => {
              if (habits.length || none) router.push('/setup/coach');
            }}
            disabled={!habits.length && !none}
          />
        )
      }
    >
      {failed && (
        <Body role="alert" size={17}>
          We can’t load the habits. Check your connection and try again.
        </Body>
      )}
      {none && (
        <Body size={17}>There’s nothing open to join right now. New ones will show up under Pools.</Body>
      )}
      <View style={styles.grid}>
        {!pools && !failed
          ? Array.from({ length: 6 }, (_, i) => <View key={i} style={[styles.empty, { width: card }]} />)
          : pools?.map((pool) => {
              const on = picked(pool);
              return (
                <Pressable
                  key={pool.id}
                  accessibilityRole="checkbox"
                  aria-checked={on}
                  accessibilityLabel={`${pool.name}. ${habitLine(pool)}`}
                  onPress={() => toggle(pool)}
                  style={{ width: card }}
                >
                  <View style={[styles.picture, on && styles.pictureOn]}>
                    <View style={StyleSheet.absoluteFill}>
                      <Art>{habitArt(pool)}</Art>
                    </View>
                    <View style={[styles.box, on && { backgroundColor: color.green }]}>{on && <Tick />}</View>
                  </View>
                  <Title size={23} leading={1} heading={false}>
                    {pool.name}
                  </Title>
                  <Body size={15} tint={color.sub}>
                    {habitLine(pool)}
                  </Body>
                </Pressable>
              );
            })}
      </View>
    </SetupScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 12 },
  empty: { height: 153, borderTopWidth: 104, borderTopColor: color.line },
  picture: { height: 104, marginBottom: 6 },
  pictureOn: { outlineWidth: 4, outlineStyle: 'solid', outlineColor: color.green },
  box: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 7,
    borderWidth: 3,
    borderColor: color.white,
    backgroundColor: '#1B203399',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
