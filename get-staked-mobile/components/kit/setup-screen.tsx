import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { color } from '@/constants/design';
import { BackButton } from './buttons';
import { Body, Title } from './text';
import { useFrame } from './use-frame';

interface Props {
  title: string;
  lead: string;
  back?: boolean;
  /** A drawing above the title. */
  art?: ReactNode;
  children: ReactNode;
  foot: ReactNode;
}

export function SetupScreen({ title, lead, back, art, children, foot }: Props) {
  const { contentTop, plainTop, backTop, bottom } = useFrame();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: color.paper }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: back ? contentTop : plainTop,
        paddingBottom: bottom,
      }}
    >
      <StatusBar style="dark" />
      {back && <BackButton top={backTop} />}
      {art}
      <Title size={46}>{title}</Title>
      <Body size={17} tint={color.sub} style={{ marginTop: 8, marginBottom: 14 }}>
        {lead}
      </Body>
      {children}
      <View style={{ marginTop: 'auto', paddingTop: 16, gap: 10 }}>{foot}</View>
    </ScrollView>
  );
}
