import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { RunArt, RunNegative } from '@/components/drawings/run';
import { AuthScreen } from '@/components/kit/auth-screen';
import { Ask, Button } from '@/components/kit/buttons';
import { DevelopingFilm } from '@/components/kit/developing-film';
import { Field } from '@/components/kit/field';
import { useFrame } from '@/components/kit/use-frame';
import { Agree } from '@/components/kit/agree';
import { useAuth } from '@/lib/auth-context';
import { developed, emailProblem, explain, passwordProblem } from '@/lib/auth-form';

export default function SignUp() {
  const { width, lift } = useFrame();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [status, setStatus] = useState<'idle' | 'busy' | 'done'>('idle');
  const emailInput = useRef<TextInput>(null);
  const passwordInput = useRef<TextInput>(null);

  async function send() {
    if (status !== 'idle') return;
    const found = { email: emailProblem(email), password: passwordProblem(password, true) };
    setErrors(found);
    if (found.email) return emailInput.current?.focus();
    if (found.password) return passwordInput.current?.focus();

    setStatus('busy');
    const { error, needsEmail } = await signUp(email.trim(), password, name.trim());
    if (error) {
      setStatus('idle');
      setErrors(
        error.code === 'weak_password'
          ? { email: '', password: 'Choose a harder password to guess.' }
          : { email: explain(error), password: '' },
      );
      return;
    }
    setStatus('done');
    // Let the photo finish developing before moving on.
    setTimeout(() => {
      setStatus('idle');
      if (needsEmail)
        router.push({ pathname: '/check-email', params: { email: email.trim(), for: 'signup' } });
      else router.dismissTo('/');
    }, 750);
  }

  return (
    <AuthScreen
      tint="peach"
      title="Day 1 starts here."
      lead="It’s free. No wallet needed yet."
      film={
        <DevelopingFilm
          width={width}
          lift={lift}
          negative={<RunNegative />}
          photo={<RunArt />}
          caption="Day 1"
          next="Day 2"
          goal={status === 'done' ? 1 : developed(email, password)}
        />
      }
    >
      <Field
        label="Display name"
        aside="(optional)"
        value={name}
        onChangeText={setName}
        autoComplete="name"
        textContentType="nickname"
        maxLength={40}
        returnKeyType="next"
        onSubmitEditing={() => emailInput.current?.focus()}
        submitBehavior="submit"
      />
      <Field
        inputRef={emailInput}
        label="Email"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setErrors({ ...errors, email: '' });
        }}
        error={errors.email}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => passwordInput.current?.focus()}
        submitBehavior="submit"
      />
      <Field
        inputRef={passwordInput}
        label="Password"
        end="6 characters or more"
        password
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setErrors({ ...errors, password: '' });
        }}
        error={errors.password}
        autoComplete="new-password"
        textContentType="newPassword"
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={send}
      />
      <Button
        main
        label={status === 'busy' ? 'Creating your account…' : 'Create account'}
        busy={status === 'busy'}
        onPress={send}
        style={{ marginTop: 6 }}
      />
      <Agree />
      <Ask text="Already have an account?" label="Log in" onPress={() => router.replace('/login')} />
    </AuthScreen>
  );
}
