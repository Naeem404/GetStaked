import { openPhotos, type PhotoSource } from './photos';
import { supabase } from './supabase';

export interface Person {
  id: string;
  name: string;
  username: string | null;
  avatar: string | null;
  streak: number;
}

const PERSON = 'id, display_name, username, avatar_url, current_streak';
const MATES = 5;

type Row = {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  current_streak: number | null;
};
const toPerson = (row: Row): Person => ({
  id: row.id,
  name: row.display_name || 'Player',
  username: row.username,
  avatar: row.avatar_url,
  streak: row.current_streak ?? 0,
});

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

async function loadPeople(ids: string[]): Promise<Map<string, Person>> {
  if (!ids.length) return new Map();
  const { data, error } = await supabase.from('profiles').select(PERSON).in('id', ids);
  if (error) throw error;
  return new Map(data.map((row) => [row.id, toPerson(row)]));
}

// ---- Friends screen ----

export interface AskedOfYou {
  id: string;
  userId: string;
  who: string;
  pool: string | null;
  /** What the photo should show. */
  shows: string | null;
  photo?: PhotoSource;
  /** An earlier photo this one looks a lot like. */
  twin?: { photo?: PhotoSource; day: string; theirs: boolean };
}

export interface FriendsNews {
  asks: AskedOfYou[];
  nudged: Set<string>;
  /** The latest friend to nudge you today. */
  nudgedBy: string | null;
  requests: number;
}

/** Everything on the Friends tab that needs you. The streaks themselves come from useToday. */
export async function loadFriendsNews(me: string): Promise<FriendsNews> {
  const [reviews, twins, nudges, requests] = await Promise.all([
    supabase.rpc('get_reviews_waiting'),
    supabase.rpc('get_review_twins'),
    supabase.rpc('nudges_today'),
    supabase
      .from('friendships')
      .select('id', { count: 'exact', head: true })
      .eq('addressee_id', me)
      .eq('status', 'pending'),
  ]);
  if (reviews.error) console.warn('Could not load photos to decide on:', reviews.error.message);
  if (twins.error) console.warn('Could not load the earlier photos:', twins.error.message);
  if (nudges.error) console.warn('Could not load nudges:', nudges.error.message);
  const waiting = reviews.data ?? [];
  const earlier = new Map((twins.data ?? []).map((twin) => [twin.review_id, twin]));
  const photos = await openPhotos([
    ...new Set([...waiting, ...earlier.values()].map((row) => row.image_url)),
  ]);
  const twinOf = (reviewId: string) => {
    const twin = earlier.get(reviewId);
    return twin && { photo: photos[twin.image_url], day: twin.day, theirs: twin.same_player };
  };
  return {
    asks: waiting.map((review) => ({
      id: review.review_id,
      userId: review.user_id,
      who: firstName(review.player_name || 'Someone'),
      pool: review.pool_name,
      shows: review.proof_description,
      photo: photos[review.image_url],
      twin: twinOf(review.review_id),
    })),
    nudged: new Set((nudges.data ?? []).filter((n) => n.by_me).map((n) => n.friend_id)),
    nudgedBy: nudges.data?.find((n) => !n.by_me)?.friend_id ?? null,
    requests: requests.count ?? 0,
  };
}

export async function decidePhoto(reviewId: string, counts: boolean) {
  const { error } = await supabase.rpc('decide_proof_review', { p_review_id: reviewId, p_counts: counts });
  if (error) throw error;
}

export async function nudge(friendId: string) {
  const { error } = await supabase.rpc('nudge_friend', { p_user_id: friendId });
  if (error) throw error;
}

// ---- Adding friends ----

export interface Circle {
  /** People who asked you, by the request's id. */
  wants: { requestId: string; person: Person }[];
  friends: Person[];
  /** People you've asked who haven't answered. */
  asked: Set<string>;
  /** People in your pools you aren't friends with yet. */
  mates: { person: Person; pool: string }[];
}

export async function loadCircle(me: string): Promise<Circle> {
  const [ties, mine] = await Promise.all([
    supabase
      .from('friendships')
      .select('id, requester_id, addressee_id, status')
      .or(`requester_id.eq.${me},addressee_id.eq.${me}`)
      .order('created_at', { ascending: false }),
    supabase.from('pool_members').select('pool_id').eq('user_id', me).eq('status', 'active'),
  ]);
  if (ties.error) throw ties.error;
  if (mine.error) throw mine.error;

  const other = (tie: (typeof ties.data)[number]) =>
    tie.requester_id === me ? tie.addressee_id : tie.requester_id;
  const known = new Set(ties.data.map(other));

  const poolIds = mine.data.map((row) => row.pool_id);
  const { data: rows, error } = poolIds.length
    ? await supabase
        .from('pool_members')
        .select('user_id, pools (name)')
        .in('pool_id', poolIds)
        .neq('user_id', me)
        .eq('status', 'active')
        .order('joined_at', { ascending: false })
        .limit(60)
    : { data: [], error: null };
  if (error) throw error;
  const mates = new Map<string, string>();
  for (const row of rows) {
    if (mates.size === MATES) break;
    if (!known.has(row.user_id) && !mates.has(row.user_id)) mates.set(row.user_id, row.pools?.name ?? '');
  }

  const people = await loadPeople([...known, ...mates.keys()]);
  const found = (id: string) => people.get(id);
  return {
    wants: ties.data.flatMap((tie) => {
      const person = tie.status === 'pending' && tie.addressee_id === me && found(tie.requester_id);
      return person ? [{ requestId: tie.id, person }] : [];
    }),
    friends: ties.data.filter((tie) => tie.status === 'accepted').flatMap((tie) => found(other(tie)) ?? []),
    asked: new Set(
      ties.data
        .filter((tie) => tie.status === 'pending' && tie.requester_id === me)
        .map((tie) => tie.addressee_id),
    ),
    mates: [...mates].flatMap(([id, pool]) => {
      const person = found(id);
      return person ? [{ person, pool }] : [];
    }),
  };
}

/** True when the database says that's enough for now. */
export const isTooMany = (err: unknown) => (err as { hint?: string } | null)?.hint === 'too_many';

/** Null when there isn't enough typed to look for anyone. */
export async function findPeople(typed: string): Promise<Person[] | null> {
  const text = typed.replace(/[^\p{L}\p{N} _.-]/gu, '').trim();
  if (text.length < 2) return null;
  const { data, error } = await supabase.rpc('find_people', { p_text: text });
  if (error) throw error;
  return data.map(toPerson);
}

export async function askToBeFriends(me: string, them: string) {
  const { error } = await supabase
    .from('friendships')
    .insert({ requester_id: me, addressee_id: them, status: 'pending' });
  if (error && error.hint !== 'already_asked') throw error;
}

export async function acceptFriend(requestId: string) {
  const { data, error } = await supabase
    .from('friendships')
    .update({ status: 'accepted' })
    .eq('id', requestId)
    .select('id');
  if (error) throw error;
  if (!data.length) throw new Error('That request is gone');
}

/** They aren't told, and can't ask again. */
export async function refuseFriend(requestId: string) {
  const { error } = await supabase.rpc('refuse_friend', { p_request_id: requestId });
  if (error) throw error;
}

/** Opens the app on this player if it's installed, and the website if it isn't. */
export const inviteLink = (username: string | null | undefined) =>
  `https://getstaked.ca/${username ? `?friend=${encodeURIComponent(username)}` : ''}`;
