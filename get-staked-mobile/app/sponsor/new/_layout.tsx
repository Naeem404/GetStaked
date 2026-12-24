import { Stack } from 'expo-router';
import { DraftProvider } from '@/components/sponsor/draft';

export default function NewChallengeLayout() {
  return (
    <DraftProvider>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
    </DraftProvider>
  );
}
