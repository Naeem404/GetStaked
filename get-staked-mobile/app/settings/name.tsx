import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { FACE_NAMES, type FaceName } from '@/components/drawings/faces';
import { Avatar, faceUri } from '@/components/kit/avatar';
import { Button, goBack } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Problem } from '@/components/kit/note';
import { Page } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { color } from '@/constants/design';
import { useAuth } from '@/lib/auth-context';

const LOOKS: Record<FaceName, string> = {
  maya: 'Black hair in a bun',
  jordan: 'Short red hair',
  sam: 'Long black hair',
  you: 'Short black hair',
  ines: 'Long brown hair',
  leo: 'Black hair, short and flat',
  tess: 'Blond hair in a bun',
  noor: 'Black hair to the chin',
};

/** Your name, username and picture: how other people see you. */
export default function EditName() {
  const { profile, updateProfile } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [username, setUsername] = useState(profile?.username ?? '');
  const [picture, setPicture] = useState(profile?.avatar_url ?? null);
  const [errors, setErrors] = useState({ name: '', username: '', form: '' });
  const [busy, setBusy] = useState(false);
  const clear = () => setErrors({ name: '', username: '', form: '' });

  const save = async () => {
    const trimmed = name.trim();
    const problems = {
      name: trimmed ? '' : 'Enter your name.',
      username: username.length < 2 && profile?.username ? 'Use at least 2 letters or numbers.' : '',
      form: '',
    };
    setErrors(problems);
    if (problems.name || problems.username) return;

    setBusy(true);
    const { error } = await updateProfile({
      display_name: trimmed,
      avatar_url: picture,
      ...(username && username !== profile?.username && { username }),
    });
    setBusy(false);
    if (!error) return goBack();
    if (error.code === '23505') setErrors({ ...problems, username: 'Someone already has that one.' });
    else setErrors({ ...problems, form: 'We couldn’t save that. Check your connection and try again.' });
  };

  const choices: { uri: string | null; says: string }[] = [
    { uri: null, says: 'Your first letter' },
    ...FACE_NAMES.map((who) => ({ uri: faceUri(who), says: LOOKS[who] })),
  ];
  return (
    <Page
      title="Your name"
      lead="This is how friends see you and find you."
      foot={
        <>
          <Problem>{errors.form}</Problem>
          <Button main label="Save" busy={busy} onPress={save} />
        </>
      }
    >
      <Field
        label="Display name"
        value={name}
        error={errors.name}
        maxLength={30}
        autoComplete="name"
        onChangeText={(text) => {
          setName(text);
          clear();
        }}
      />
      <Field
        label="Username"
        value={username}
        error={errors.username}
        maxLength={30}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        onChangeText={(text) => {
          setUsername(text.toLowerCase().replace(/[^a-z0-9_]/g, ''));
          clear();
        }}
      />
      <Body weight="semi" accessibilityRole="header" style={{ marginTop: 20, marginBottom: 12 }}>
        Picture
      </Body>
      <View style={styles.faces} accessibilityRole="radiogroup" accessibilityLabel="Picture">
        {choices.map(({ uri, says }) => {
          const on = picture === uri;
          return (
            <Pressable
              key={says}
              accessibilityRole="radio"
              aria-checked={on}
              accessibilityLabel={says}
              onPress={() => setPicture(uri)}
              style={[styles.ring, on && { borderColor: color.ink }]}
            >
              <Avatar name={name || 'You'} uri={uri} size={56} />
            </Pressable>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginHorizontal: -6 },
  ring: { padding: 3, borderWidth: 3, borderColor: 'transparent', borderRadius: 34 },
});
