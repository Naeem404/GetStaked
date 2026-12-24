import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AuthError, Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { Tables } from './database.types';
import { cancelReminders } from './reminders';

type Profile = Tables<'profiles'>;
type Result = { error: AuthError | null };

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  /** Set when an emailed link had expired or was already used. */
  linkFailed: boolean;
  /** `needsEmail` is true when the person has to tap a link in their email first. */
  signUp: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<Result & { needsEmail: boolean }>;
  signIn: (email: string, password: string) => Promise<Result>;
  /** Log in with what was just typed on the sign up screen, once the email link is tapped. */
  retrySignUp: () => Promise<Result>;
  sendPasswordLink: (email: string) => Promise<Result>;
  setPassword: (password: string) => Promise<Result>;
  /** Checks it's really them before something important changes. */
  checkPassword: (password: string) => Promise<Result>;
  /** `needsLink` is true when the new address has to be confirmed by email first. */
  changeEmail: (email: string) => Promise<Result & { needsLink: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [linkFailed, setLinkFailed] = useState(false);
  // Kept in memory only, for the "I've tapped the link" button.
  const typed = useRef<{ email: string; password: string } | null>(null);
  const user = session?.user ?? null;

  const fetchProfile = useCallback(async (userId: string) => {
    let { data, error } = await supabase.rpc('my_profile');
    // Before 20261230000000_private_profiles, the table itself still had everything.
    if (error?.code === 'PGRST202')
      ({ data, error } = await supabase.from('profiles').select('*').eq('id', userId));
    if (error) console.warn('Could not load the profile:', error.message);
    else setProfile(data?.[0] ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next?.user) {
        // Supabase holds a lock while this callback runs, and a query in here waits for
        // that lock forever. Let the callback finish first.
        setTimeout(() => fetchProfile(next.user.id), 0);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [fetchProfile]);

  // Emailed links open the app with the session after the # in the address.
  useEffect(() => {
    const open = async (url: string | null) => {
      const params = new URLSearchParams(url?.split('#')[1] ?? '');
      const access_token = params.get('access_token');
      const refresh_token = params.get('refresh_token');
      if (access_token && refresh_token) {
        const { error } = await supabase.auth.setSession({ access_token, refresh_token });
        setLinkFailed(!!error);
      } else if (params.get('error')) {
        setLinkFailed(true);
      }
    };
    Linking.getInitialURL().then(open);
    const listener = Linking.addEventListener('url', ({ url }) => open(url));
    return () => listener.remove();
  }, []);

  async function signUp(email: string, password: string, displayName?: string) {
    typed.current = { email, password };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName || email.split('@')[0] },
        emailRedirectTo: Linking.createURL('/'),
      },
    });
    return { error, needsEmail: !error && !data.session };
  }

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  }

  async function retrySignUp() {
    if (session || !typed.current) return { error: null };
    return signIn(typed.current.email, typed.current.password);
  }

  async function sendPasswordLink(email: string) {
    setLinkFailed(false);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: Linking.createURL('/reset-password'),
    });
    return { error };
  }

  async function setPassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    return { error };
  }

  async function changeEmail(email: string) {
    const { data, error } = await supabase.auth.updateUser(
      { email },
      { emailRedirectTo: Linking.createURL('/') },
    );
    return { error, needsLink: !error && data.user.email?.toLowerCase() !== email.toLowerCase() };
  }

  async function signOut() {
    typed.current = null;
    cancelReminders().catch(() => {});
    // Always leaves this phone logged out, even with no connection.
    await supabase.auth.signOut({ scope: 'local' });
  }

  async function updateProfile(updates: Partial<Profile>) {
    if (!user) return { error: new Error('Not authenticated') };
    const { error } = await supabase.from('profiles').update(updates).eq('id', user.id);
    if (!error) setProfile((now) => (now ? { ...now, ...updates } : null));
    return { error };
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        loading,
        linkFailed,
        signUp,
        signIn,
        retrySignUp,
        sendPasswordLink,
        setPassword,
        checkPassword: (password) => signIn(user?.email ?? '', password),
        changeEmail,
        signOut,
        updateProfile,
        refreshProfile: async () => {
          if (user) await fetchProfile(user.id);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
