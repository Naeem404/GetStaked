import { ActivityIndicator, View } from 'react-native';
import { color } from '@/constants/design';
import { Button } from './buttons';
import { Body } from './text';

/** What to show in place of something that is still loading, or couldn't be loaded. */
export function LoadingOr({ failed, what, onRetry }: { failed: boolean; what: string; onRetry: () => void }) {
  if (!failed) {
    return <ActivityIndicator color={color.ink} accessibilityLabel="Loading" style={{ marginTop: 40 }} />;
  }
  return (
    <View style={{ gap: 18, marginTop: 16 }}>
      <Body size={17} role="alert">
        We can’t load {what}. Check your connection and try again.
      </Body>
      <Button main label="Try again" onPress={onRetry} />
    </View>
  );
}
