import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Welcome } from '@/components/welcome';
import { useAuth } from '@/lib/auth-context';
import { needsSetup } from '@/lib/setup';

/** Sends each person to the right place: the welcome, setting up, or the app. */
export default function Start() {
  const { user } = useAuth();
  // From an invite link: getstaked.ca/?friend=username or getstaked.ca/?pool=id
  const { friend, pool } = useLocalSearchParams<{ friend?: string; pool?: string }>();
  const [next, setNext] = useState<{ userId: string; setup: boolean } | null>(null);

  useEffect(() => {
    if (!user) return;
    let current = true;
    needsSetup(user).then((setup) => current && setNext({ userId: user.id, setup }));
    return () => {
      current = false;
    };
  }, [user]);

  if (!user) return <Welcome />;
  if (next?.userId !== user.id) return null;
  if (friend && !next.setup) return <Redirect href={{ pathname: '/add-friends', params: { friend } }} />;
  if (pool && !next.setup) return <Redirect href={{ pathname: '/pool/[id]', params: { id: pool } }} />;
  return <Redirect href={next.setup ? '/setup/habits' : '/home'} />;
}
