import {
  SofiaSans_400Regular,
  SofiaSans_500Medium,
  SofiaSans_600SemiBold,
  SofiaSans_700Bold,
} from '@expo-google-fonts/sofia-sans';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { WalletProvider } from '@/components/wallet/phantom';
import { color } from '@/constants/design';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { TodayProvider } from '@/lib/today';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, failed] = useFonts({
    SofiaSans_400Regular,
    SofiaSans_500Medium,
    SofiaSans_600SemiBold,
    SofiaSans_700Bold,
    SofiaSansExtraCondensed_800ExtraBold,
  });

  return (
    <GestureHandlerRootView
      style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? color.line : color.paper }}
    >
      <WalletProvider>
        <AuthProvider>
          <TodayProvider>{(ready || failed) && <Screens />}</TodayProvider>
        </AuthProvider>
      </WalletProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const { loading } = useAuth();
  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);
  if (loading) return null;

  return (
    // On the web this is a preview, so keep it the width of a phone.
    <View
      style={
        Platform.OS === 'web' ? { flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center' } : { flex: 1 }
      }
    >
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.paper },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="setup" options={{ gestureEnabled: false }} />
        <Stack.Screen name="home" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="phantom-auth-callback" options={{ animation: 'none' }} />
        <Stack.Screen name="missed" options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack>
    </View>
  );
}
