import { router } from 'expo-router';
import { useState } from 'react';
import { AuthScreen } from '@/components/kit/auth-screen';
import { Button } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { useAuth } from '@/lib/auth-context';
import { explain, passwordProblem } from '@/lib/auth-form';

/** Where the emailed password link lands. */
export default function ResetPassword() {
  const { session, linkFailed, setPassword } = useAuth();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (linkFailed || !session) {
    return (
      <AuthScreen
        tint="sky"
        title="That link has run out."
        lead="Links work once, and only for an hour. We can send you a new one."
      >
        <Button
          main
          label="Send a new link"
          onPress={() => router.replace('/forgot')}
          style={{ marginTop: 6 }}
        />
      </AuthScreen>
    );
  }

  async function save() {
    if (busy) return;
    const problem = passwordProblem(value, true);
    setError(problem);
    if (problem) return;
    setBusy(true);
    const { error: failed } = await setPassword(value);
    setBusy(false);
    if (failed) setError(explain(failed));
    else router.dismissTo('/');
  }

  return (
    <AuthScreen tint="sky" title="Set a new password." lead="Then get back to your streak.">
      <Field
        label="New password"
        end="6 characters or more"
        password
        value={value}
        onChangeText={(next) => {
          setValue(next);
          setError('');
        }}
        error={error}
        autoComplete="new-password"
        textContentType="newPassword"
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={save}
      />
      <Button
        main
        label={busy ? 'Saving…' : 'Save password'}
        busy={busy}
        onPress={save}
        style={{ marginTop: 6 }}
      />
    </AuthScreen>
  );
}
