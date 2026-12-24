import { Redirect, useLocalSearchParams } from 'expo-router';

/** Keeps older links working: getstaked://auth and getstaked.ca/auth. */
export default function Auth() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  return <Redirect href={mode === 'reset' ? '/reset-password' : mode === 'signup' ? '/signup' : '/login'} />;
}
