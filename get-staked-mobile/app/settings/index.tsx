import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Button } from '@/components/kit/buttons';
import { LineRow } from '@/components/kit/line-row';
import { Page } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';
import { openSite } from '@/lib/links';

export default function Settings() {
  const { user, profile, signOut } = useAuth();
  const name = profile?.display_name || 'Add your name';

  return (
    <Page title="Settings">
      <LineRow
        title="Display name"
        line={profile?.username ? `${name}, @${profile.username}` : name}
        onPress={() => router.push('/settings/name')}
      />
      <LineRow title="Email" line={user?.email} onPress={() => router.push('/settings/email')} />
      <LineRow title="Password" line="Change it" onPress={() => router.push('/settings/password')} />
      <LineRow title="Photos" line="Who can see them" onPress={() => router.push('/settings/photos')} />
      <LineRow title="Help" line="Ask us anything" onPress={() => router.push('/settings/help')} />
      <LineRow title="Privacy" line="What we keep, and why" onPress={() => openSite('privacy')} />
      <LineRow title="Terms" line="The rules" onPress={() => openSite('terms')} />
      <Button label="Log out" onPress={signOut} style={{ marginTop: 28 }} />
      <View style={{ alignItems: 'center', marginTop: 20 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/settings/delete')}
          hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
        >
          <Body weight="semi" tint={color.error} style={{ textDecorationLine: 'underline' }}>
            Delete my account
          </Body>
        </Pressable>
      </View>
    </Page>
  );
}
