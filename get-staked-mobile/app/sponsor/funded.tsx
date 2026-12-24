import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, goBack } from '@/components/kit/buttons';
import { Body, Title } from '@/components/kit/text';
import { useFrame } from '@/components/kit/use-frame';
import { Prizes } from '@/components/sponsor/spots';
import { color } from '@/constants/design';
import { inviteLink } from '@/lib/sponsor';

export default function Funded() {
  const { id, spots, sum } = useLocalSearchParams<{ id: string; spots: string; sum: string }>();
  const { contentTop, bottom, width } = useFrame();
  const [copied, setCopied] = useState(false);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: color.ink }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: contentTop - 20,
        paddingHorizontal: 20,
        paddingBottom: bottom,
      }}
    >
      <StatusBar style="light" />
      <Prizes count={Math.min(200, Number(spots) || 0)} width={width - 40} />
      <Title size={72} tint={color.white} style={{ marginTop: 34 }}>
        It’s funded.
      </Title>
      <Body size={17} tint="#C9D1E6" style={{ marginTop: 8, marginBottom: 18 }}>
        {sum} is locked in the vault. One green square for every prize you put up.
      </Body>
      <View style={{ marginTop: 'auto', paddingTop: 16, gap: 10 }}>
        <Button
          main
          label={copied ? 'Link copied' : 'Copy the invite link'}
          onPress={async () => setCopied(await Clipboard.setStringAsync(inviteLink(id)))}
        />
        <Button light label="See your pools" onPress={goBack} />
      </View>
    </ScrollView>
  );
}
