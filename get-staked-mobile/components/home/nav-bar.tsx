import { Pressable, StyleSheet, View } from 'react-native';
import { Circle, Path, Rect } from 'react-native-svg';
import { Icon } from '@/components/kit/buttons';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';

export const TABS = ['friends', 'pools', 'camera', 'streak', 'you'] as const;
export type Tab = (typeof TABS)[number];

const OFF = '#A9B2CF';
const LABELS: Record<Exclude<Tab, 'camera'>, string> = {
  friends: 'Friends',
  pools: 'Pools',
  streak: 'Streak',
  you: 'You',
};

function TabIcon({ tab, tint }: { tab: Exclude<Tab, 'camera'>; tint: string }) {
  return (
    <Icon color={tint}>
      {tab === 'friends' && (
        <>
          <Circle cx={10} cy={9.5} r={4} />
          <Path d="M3 23c0-5 3-7.5 7-7.5s7 2.5 7 7.5M18 5.8a4 4 0 0 1 0 7.4M20.5 16.2c3 .8 4.5 3.3 4.5 6.8" />
        </>
      )}
      {tab === 'pools' && <Path d="M7 25V4M7 5h14l-3.5 5L21 15H7" />}
      {tab === 'streak' && (
        <>
          <Rect x={4} y={4} width={8.5} height={8.5} rx={1.5} />
          <Rect x={15.5} y={4} width={8.5} height={8.5} rx={1.5} fill={tint} />
          <Rect x={4} y={15.5} width={8.5} height={8.5} rx={1.5} fill={tint} />
          <Rect x={15.5} y={15.5} width={8.5} height={8.5} rx={1.5} fill={tint} />
        </>
      )}
      {tab === 'you' && (
        <>
          <Circle cx={14} cy={9.5} r={4.7} />
          <Path d="M5 24.5c0-5.5 4-8.5 9-8.5s9 3 9 8.5" />
        </>
      )}
    </Icon>
  );
}

export function CameraIcon({ size = 28, tint }: { size?: number; tint: string }) {
  return (
    <Icon size={size} color={tint}>
      <Path d="M3 9h5l2-3.5h8L20 9h5v14H3Z" />
      <Circle cx={14} cy={15.5} r={4.2} />
    </Icon>
  );
}

interface Props {
  tab: Tab;
  height: number;
  /** Hidden while a photo is being checked. */
  showButton: boolean;
  onTab: (tab: Tab) => void;
  /** The big middle button: opens the camera, then takes the photo. */
  onMiddle: () => void;
}

export function NavBar({ tab, height, showButton, onTab, onMiddle }: Props) {
  return (
    <>
      <View accessibilityRole="tablist" style={[styles.bar, { height }]}>
        {TABS.map((name) =>
          name === 'camera' ? (
            <View key={name} style={styles.item} />
          ) : (
            <Pressable
              key={name}
              accessibilityRole="tab"
              aria-selected={tab === name}
              accessibilityLabel={LABELS[name]}
              onPress={() => onTab(name)}
              style={styles.item}
            >
              <TabIcon tab={name} tint={tab === name ? color.white : OFF} />
              <Body
                size={13}
                weight="semi"
                tint={tab === name ? color.white : OFF}
                maxFontSizeMultiplier={1.2}
              >
                {LABELS[name]}
              </Body>
            </Pressable>
          ),
        )}
      </View>
      {/* Beside the bar, not inside it: Android ignores taps outside a parent's edges. */}
      {showButton && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tab === 'camera' ? 'Take today’s photo' : 'Open the camera'}
          onPress={onMiddle}
          style={({ pressed }) => [
            styles.ring,
            { bottom: height - 54 },
            pressed && { transform: [{ scale: 0.94 }] },
          ]}
        >
          <View style={styles.middle}>
            <CameraIcon size={42} tint={color.ink} />
          </View>
        </Pressable>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: color.ink, flexDirection: 'row', paddingHorizontal: 4 },
  item: { flex: 1, height: 62, alignItems: 'center', justifyContent: 'center', gap: 2 },
  ring: {
    position: 'absolute',
    alignSelf: 'center',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: color.white,
    zIndex: 5,
  },
  middle: {
    flex: 1,
    borderRadius: 46,
    borderWidth: 6,
    borderColor: color.ink,
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
