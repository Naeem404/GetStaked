// @ts-nocheck: runs on Deno (Supabase Edge Functions), not Node.js
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

// Deletes the account of whoever is asking, and nobody else's: the player is read from
// their own login, never from the request.

const BUCKET = 'proof-images';
const PAGE = 100;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Photos are kept at player/pool/time.jpg. */
async function removePhotos(admin: SupabaseClient, folder: string) {
  const bucket = admin.storage.from(BUCKET);
  for (;;) {
    const { data, error } = await bucket.list(folder, { limit: PAGE });
    if (error) throw error;
    // Folders come back without an id.
    const files = data.filter((item) => item.id).map((item) => `${folder}/${item.name}`);
    const folders = data.filter((item) => !item.id);
    for (const inner of folders) await removePhotos(admin, `${folder}/${inner.name}`);
    if (files.length) {
      const { data: gone, error: removeError } = await bucket.remove(files);
      if (removeError) throw removeError;
      if (!gone.length) throw new Error('The photos could not be removed');
    }
    if (data.length < PAGE) return;
  }
}

export async function handle(req: Request, admin: SupabaseClient): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'Use POST' }, 405);

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return reply({ error: 'Log in first' }, 401);
  const userId = data.user.id;

  // Running, or with money still in its vault. If this can't be answered, stop here.
  const { data: sponsoring, error: sponsorError } = await admin.rpc('is_sponsoring', { p_user_id: userId });
  if (sponsorError) return reply({ error: 'failed' }, 500);
  if (sponsoring) return reply({ error: 'still_sponsoring' }, 409);

  try {
    // Photos first. If something fails here the account is still there to try again,
    // and no photo is ever left behind without an owner.
    await removePhotos(admin, userId);
    const { error: deleteError } = await admin.rpc('delete_account', { p_user_id: userId });
    if (deleteError) throw deleteError;
    return reply({ deleted: true });
  } catch (err) {
    console.error('Could not delete the account:', err);
    return reply({ error: 'failed' }, 500);
  }
}

if (import.meta.main) {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  Deno.serve((req) => handle(req, admin));
}
