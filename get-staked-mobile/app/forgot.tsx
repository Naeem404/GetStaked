import { router } from 'expo-router';
import { useState } from 'react';
import { AuthScreen } from '@/components/kit/auth-screen';
import { Button } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { useAuth } from '@/lib/auth-context';
import { emailProblem, explain } from '@/lib/auth-form';

export default function Forgot() {
  const { sendPasswordLink } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function send() {
    if (busy) return;
    const problem = emailProblem(email);
    setError(problem);
    if (problem) return;
    setBusy(true);
    const { error: failed } = await sendPasswordLink(email.trim());
    setBusy(false);
    if (failed) setError(explain(failed));
    else router.push({ pathname: '/check-email', params: { email: email.trim(), for: 'password' } });
  }

  return (
    <AuthScreen
      tint="sky"
      title="Forgot your password?"
      lead="Enter your email and we’ll send you a link to set a new one."
    >
      <Field
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setError('');
        }}
        error={error}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="username"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="send"
        onSubmitEditing={send}
      />
      <Button
        main
        label={busy ? 'Sending…' : 'Send the link'}
        busy={busy}
        onPress={send}
        style={{ marginTop: 6 }}
      />
    </AuthScreen>
  );
}
