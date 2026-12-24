import { StyleSheet, View } from 'react-native';
import { color } from '@/constants/design';

/** The dot beside a choice. The row around it is what gets tapped. */
export const Radio = ({ on }: { on: boolean }) => (
  <View style={[styles.radio, on && { borderColor: color.green, backgroundColor: color.ink }]}>
    {on && <View style={styles.dot} />}
  </View>
);

const styles = StyleSheet.create({
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#767676',
    backgroundColor: color.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: color.green },
});
