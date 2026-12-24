import { Redirect, Stack } from 'expo-router';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';

export default function SettingsLayout() {
  const { user } = useAuth();
  // Also where logging out and deleting the account end up.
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
