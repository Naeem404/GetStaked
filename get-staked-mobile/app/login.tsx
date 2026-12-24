import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { ReadArt, ReadNegative } from '@/components/drawings/read';
import { AuthScreen } from '@/components/kit/auth-screen';
import { Ask, Button, TextButton } from '@/components/kit/buttons';
import { DevelopingFilm } from '@/components/kit/developing-film';
import { Field } from '@/components/kit/field';
import { useFrame } from '@/components/kit/use-frame';
import { useAuth } from '@/lib/auth-context';
import { developed, emailProblem, explain, passwordProblem } from '@/lib/auth-form';

export default function LogIn() {
  const { width, lift } = useFrame();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [status, setStatus] = useState<'idle' | 'busy' | 'done'>('idle');
  const emailInput = useRef<TextInput>(null);
  const passwordInput = useRef<TextInput>(null);

  async function send() {
    if (status !== 'idle') return;
    const found = { email: emailProblem(email), password: passwordProblem(password, false) };
    setErrors(found);
    if (found.email) return emailInput.current?.focus();
    if (found.password) return passwordInput.current?.focus();

    setStatus('busy');
    const { error } = await signIn(email.trim(), password);
    if (error) {
      setStatus('idle');
      setErrors({ email: '', password: explain(error) });
      return;
    }
    setStatus('done');
    setTimeout(() => router.dismissTo('/'), 750);
  }

  return (
    <AuthScreen
      tint="sky"
      title="Got today’s photo?"
      lead="Log in and keep your streak going."
      film={
        <DevelopingFilm
          width={width}
          lift={lift}
          negative={<ReadNegative />}
          photo={<ReadArt />}
          caption="Today"
          next="Tomorrow"
          goal={status === 'done' ? 1 : developed(email, password)}
        />
      }
    >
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
        textContentType="username"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => passwordInput.current?.focus()}
        submitBehavior="submit"
      />
      <Field
        inputRef={passwordInput}
        label="Password"
        end={<TextButton label="Forgot it?" onPress={() => router.push('/forgot')} />}
        password
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setErrors({ ...errors, password: '' });
        }}
        error={errors.password}
        autoComplete="current-password"
        textContentType="password"
        autoCapitalize="none"
        returnKeyType="go"
        onSubmitEditing={send}
      />
      <Button
        main
        label={status === 'busy' ? 'Logging in…' : 'Log in'}
        busy={status === 'busy'}
        onPress={send}
        style={{ marginTop: 6 }}
      />
      <Ask text="New here?" label="Create an account" onPress={() => router.replace('/signup')} />
    </AuthScreen>
  );
}
