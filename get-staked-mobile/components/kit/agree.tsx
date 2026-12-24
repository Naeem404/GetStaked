import { Text } from 'react-native';
import { color } from '@/constants/design';
import { openSite } from '@/lib/links';
import { Body } from './text';

/** Sits under "Create account". */
export function Agree() {
  return (
    <Body size={15} tint={color.sub} style={{ marginTop: 12, textAlign: 'center' }}>
      By creating an account you agree to the <Page label="Terms" page="terms" /> and{' '}
      <Page label="Privacy Policy" page="privacy" />, and confirm you’re 18 or older.
    </Body>
  );
}

const Page = ({ label, page }: { label: string; page: 'privacy' | 'terms' }) => (
  <Text
    accessibilityRole="link"
    onPress={() => openSite(page)}
    style={{ color: color.ink, textDecorationLine: 'underline' }}
  >
    {label}
  </Text>
);
