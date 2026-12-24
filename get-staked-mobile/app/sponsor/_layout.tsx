import { Redirect, Stack } from 'expo-router';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';

export default function SponsorLayout() {
  const { user } = useAuth();
  if (!user) return <Redirect href="/" />;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: color.paper },
        animation: 'slide_from_right',
      }}
    />
  );
}
