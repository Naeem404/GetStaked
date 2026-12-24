import { router } from 'expo-router';
import { useState } from 'react';
import { Button, goBack, TextButton } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Page } from '@/components/kit/page';
import { useAuth } from '@/lib/auth-context';
import { explain, passwordProblem } from '@/lib/auth-form';

export default function ChangePassword() {
  const { checkPassword, setPassword } = useAuth();
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState({ old: '', next: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const save = async () => {
    const problems = { old: passwordProblem(old, false), next: passwordProblem(next, true) };
    setErrors(problems);
    if (problems.old || problems.next) return;

    setBusy(true);
    const { error: wrong } = await checkPassword(old);
    if (wrong) {
      const said = wrong.code === 'invalid_credentials' ? 'That’s not your password.' : explain(wrong);
      setErrors({ old: said, next: '' });
      return setBusy(false);
    }
    const { error } = await setPassword(next);
    setBusy(false);
    if (error) setErrors({ old: '', next: explain(error) });
    else setDone(true);
  };

  if (done) {
    return (
      <Page
        title="Password changed"
        lead="Use the new one next time you log in."
        foot={<Button main label="Done" onPress={goBack} />}
      />
    );
  }
  return (
    <Page
      title="Change your password"
      foot={<Button main label="Save password" busy={busy} onPress={save} />}
    >
      <Field
        label="Password now"
        end={<TextButton label="Forgot it?" onPress={() => router.push('/forgot')} />}
        password
        value={old}
        error={errors.old}
        onChangeText={(text) => {
          setOld(text);
          setErrors((all) => ({ ...all, old: '' }));
        }}
        autoComplete="current-password"
        textContentType="password"
        autoCapitalize="none"
      />
      <Field
        label="New password"
        end="6 characters or more"
        password
        value={next}
        error={errors.next}
        onChangeText={(text) => {
          setNext(text);
          setErrors((all) => ({ ...all, next: '' }));
        }}
        autoComplete="new-password"
        textContentType="newPassword"
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={save}
      />
    </Page>
  );
}
