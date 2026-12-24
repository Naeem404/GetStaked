import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { color } from '@/constants/design';

/**
 * Where Phantom sends people back to. Its kit reads the answer by itself, so this only
 * has to exist and get out of the way: the wallet screen underneath is still waiting.
 */
export default function PhantomAuthCallback() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/wallet');
  }, []);
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.paper }}>
      <ActivityIndicator color={color.ink} accessibilityLabel="Connecting your wallet" />
    </View>
  );
}
