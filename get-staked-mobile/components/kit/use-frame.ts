import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const web = Platform.OS === 'web';

/**
 * Sizes and safe edges for a screen. The design is drawn on 390 x 844 with room for the
 * status bar. The web build is only a preview, so it is held to a phone's width there.
 */
export function useFrame() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const top = web ? 46 : insets.top;
  return {
    width: web ? Math.min(window.width, 430) : window.width,
    height: window.height,
    /** Where the round back button sits. */
    backTop: top + 4,
    /** Where a screen's content starts below the back button. */
    contentTop: top + 66,
    /** The same, for screens with no back button. */
    plainTop: top + 18,
    bottom: Math.max(28, insets.bottom),
    /** The tab bar: its buttons, then room for the phone's own bar. */
    navHeight: 62 + Math.max(22, insets.bottom),
    /** How far to push down a header drawn right up to the top edge, so the status bar clears it. */
    lift: web ? 0 : Math.max(0, insets.top - 18),
  };
}
