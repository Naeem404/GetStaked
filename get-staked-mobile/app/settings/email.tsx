import { useState } from 'react';
import { Button, goBack } from '@/components/kit/buttons';
import { Field } from '@/components/kit/field';
import { Page } from '@/components/kit/page';
import { useAuth } from '@/lib/auth-context';
import { emailProblem, explain, passwordProblem } from '@/lib/auth-form';

export default function ChangeEmail() {
  const { user, checkPassword, changeEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<'saved' | 'link' | null>(null);

  const save = async () => {
    const next = email.trim();
    const same = next.toLowerCase() === user?.email?.toLowerCase();
    const problems = {
      email: same ? 'That’s already your email.' : emailProblem(next),
      password: passwordProblem(password, false),
    };
    setErrors(problems);
    if (problems.email || problems.password) return;

    setBusy(true);
    const { error: wrong } = await checkPassword(password);
    if (wrong) {
      const said = wrong.code === 'invalid_credentials' ? 'That’s not your password.' : explain(wrong);
      setErrors({ email: '', password: said });
      return setBusy(false);
    }
    const { error, needsLink } = await changeEmail(next);
    setBusy(false);
    if (error) setErrors({ email: explain(error), password: '' });
    else setDone(needsLink ? 'link' : 'saved');
  };

  if (done) {
    return (
      <Page
        title={done === 'link' ? 'Check your email' : 'Email changed'}
        lead={
          done === 'link'
            ? `Tap the link we sent to ${email.trim()}. Until then, keep logging in with ${user?.email}.`
            : `Log in with ${email.trim()} from now on.`
        }
        foot={<Button main label="Done" onPress={goBack} />}
      />
    );
  }
  return (
    <Page
      title="Change your email"
      lead={`It’s ${user?.email} now.`}
      foot={<Button main label="Change email" busy={busy} onPress={save} />}
    >
      <Field
        label="New email"
        value={email}
        error={errors.email}
        onChangeText={(text) => {
          setEmail(text);
          setErrors((all) => ({ ...all, email: '' }));
        }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        inputMode="email"
      />
      <Field
        label="Your password"
        password
        value={password}
        error={errors.password}
        onChangeText={(text) => {
          setPassword(text);
          setErrors((all) => ({ ...all, password: '' }));
        }}
        autoComplete="current-password"
        textContentType="password"
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={save}
      />
    </Page>
  );
}
