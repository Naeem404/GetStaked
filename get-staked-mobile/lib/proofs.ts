import { uploadPhoto } from './photos';
import { supabase } from './supabase';

export type Verdict =
  /** `used` means this exact photo was sent before. */
  | { status: 'approved' | 'rejected'; saw: string; used: boolean }
  /**
   * `decider` is who was asked. `checked` is false when the AI couldn't look at all.
   * `near` means it looks a lot like an earlier photo.
   */
  | { status: 'waiting'; decider: string | null; checked: boolean; near: boolean }
  /** Today was already green, for example from another phone. */
  | { status: 'already' }
  /** This would have been the fourth photo today. */
  | { status: 'limit' }
  /** Too many files today, over every habit. */
  | { status: 'full' };

/** Photos for one habit in one day. The database holds everyone to it. */
export const PHOTOS_A_DAY = 3;
const ANSWER_WITHIN_MS = 45_000;

/**
 * Sends today's photo for one habit and waits for the answer. Throws if the photo
 * never arrived. Once it has, any problem with the check means a person decides:
 * the app never approves a photo itself, and the database wouldn't let it.
 */
export async function sendProof(
  userId: string,
  habit: { poolId: string; memberId: string },
  base64: string,
): Promise<Verdict> {
  const path = await uploadPhoto(userId, habit.poolId, base64);
  if (!path) return { status: 'full' };
  const { data: proof, error } = await supabase
    .from('proofs')
    .insert({ pool_id: habit.poolId, user_id: userId, member_id: habit.memberId, image_url: path })
    .select('id')
    .single();
  if (error?.hint === 'already_done') return { status: 'already' };
  if (error?.hint === 'three_a_day') return { status: 'limit' };
  if (error) throw error;

  let checked = false;
  let near = false;
  try {
    const { data, error: checkError } = await within(
      ANSWER_WITHIN_MS,
      supabase.functions.invoke('verify-proof', { body: { proof_id: proof.id } }),
    );
    if (checkError) throw checkError;
    if (data?.status === 'approved' || data?.status === 'rejected') {
      return { status: data.status, saw: data.saw || '', used: data.seen === 'used' };
    }
    if (data?.status !== 'needs_review') throw new Error('No answer');
    checked = data.confidence != null;
    near = data.seen === 'near';
  } catch (err) {
    console.warn('The AI check didn’t answer, so a person will be asked:', err);
    const { error: askError } = await supabase.rpc('request_proof_review', { p_proof_id: proof.id });
    if (askError) console.warn('Could not ask a person yet:', askError.message);
  }
  return { status: 'waiting', checked, near, decider: await whoDecides(proof.id) };
}

async function whoDecides(proofId: string): Promise<string | null> {
  const { data: review } = await supabase
    .from('proof_reviews')
    .select('reviewer_id')
    .eq('proof_id', proofId)
    .eq('status', 'pending')
    .limit(1)
    .maybeSingle();
  if (!review?.reviewer_id) return null;
  const { data: person } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', review.reviewer_id)
    .maybeSingle();
  return person?.display_name || 'Someone in your pool';
}

function within<T>(ms: number, work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Took too long')), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}
