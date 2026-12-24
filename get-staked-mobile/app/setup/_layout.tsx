import { Redirect, Stack } from 'expo-router';
import { createContext, useContext, useState } from 'react';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import type { Coach, HabitPool } from '@/lib/setup';

interface Choices {
  habits: HabitPool[];
  setHabits: (next: HabitPool[]) => void;
  coach: Coach;
  setCoach: (next: Coach) => void;
}

const ChoicesContext = createContext<Choices | null>(null);

/** What has been picked so far. Nothing is saved until the last step. */
export function useChoices() {
  const choices = useContext(ChoicesContext);
  if (!choices) throw new Error('useChoices only works inside setup');
  return choices;
}

export default function SetupLayout() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<HabitPool[]>([]);
  const [coach, setCoach] = useState<Coach>('hype_beast');
  if (!user) return <Redirect href="/" />;

  return (
    <ChoicesContext.Provider value={{ habits, setHabits, coach, setCoach }}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.paper },
          animation: 'slide_from_right',
        }}
      />
    </ChoicesContext.Provider>
  );
}
