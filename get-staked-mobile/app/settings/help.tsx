import { Linking, View } from 'react-native';
import { Button } from '@/components/kit/buttons';
import { Page } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';

/** Where "Email us" goes. The button stays hidden until there is an address. */
const SUPPORT_EMAIL = '';

const ANSWERS = [
  [
    'What counts as a photo?',
    'Each pool says what to show. The AI checks it, and if it can’t tell, a person decides.',
  ],
  ['My photo was turned down.', 'Take another one. You can try as often as you like until midnight.'],
  ['When does the day end?', 'At midnight where you are.'],
  [
    'What if I miss a day?',
    'Your streak goes back to 0. The days you’ve proved still count, and you never lose money.',
  ],
  [
    'Where do rewards come from?',
    'A sponsor puts them up before a challenge opens. Joining is free, and other players never pay for them.',
  ],
  ['Is it real money?', 'Not yet. Rewards are test SOL for now, with no real value.'],
];

export default function Help() {
  return (
    <Page title="Help" lead={SUPPORT_EMAIL ? 'Ask us anything.' : 'The things people ask most.'}>
      {ANSWERS.map(([question, answer]) => (
        <View key={question} accessible style={{ marginBottom: 16 }}>
          <Body size={18} weight="bold">
            {question}
          </Body>
          <Body tint={color.sub}>{answer}</Body>
        </View>
      ))}
      {!!SUPPORT_EMAIL && (
        <Button label="Email us" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
      )}
    </Page>
  );
}
