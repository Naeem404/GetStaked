import { useState } from 'react';
import { Button, goBack } from '@/components/kit/buttons';
import { Problem } from '@/components/kit/note';
import { Page } from '@/components/kit/page';
import { Body } from '@/components/kit/text';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

export default function DeleteAccount() {
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remove = async () => {
    setBusy(true);
    setError('');
    const { data, error: failed } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (data?.deleted) return signOut();
    setBusy(false);
    setError(
      failed?.context?.status === 409
        ? 'A pool you sponsor is still running, or has money in its vault. Take that back first, once it ends.'
        : 'We couldn’t delete your account. Check your connection and try again.',
    );
  };

  return (
    <Page
      title="Delete your account?"
      lead="This can’t be undone."
      foot={
        <>
          <Problem>{error}</Problem>
          <Button main label="Delete everything" busy={busy} onPress={remove} />
          <Button label="Keep my account" disabled={busy} onPress={goBack} style={{ marginTop: 10 }} />
        </>
      }
    >
      <Body size={18}>
        Your photos, squares, streak and friends are all deleted, and you leave every pool you’re in.
      </Body>
    </Page>
  );
}
