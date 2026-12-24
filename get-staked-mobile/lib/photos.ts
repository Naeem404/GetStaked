import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';

const BUCKET = 'proof-images';
const LINK_SECONDS = 60 * 60;

/** proofs.image_url is the path in the bucket. Older rows hold the whole public link. */
export const photoPath = (imageUrl: string) =>
  decodeURIComponent((imageUrl.split(`/${BUCKET}/`)[1] ?? imageUrl).split('?')[0]);

export interface PhotoSource {
  uri: string;
  /** Links change every time. This keeps one copy of each photo on the phone. */
  cacheKey?: string;
}

/** Photos are private, so opening one needs a link that runs out. */
export async function openPhotos(imageUrls: string[]): Promise<Record<string, PhotoSource>> {
  if (!imageUrls.length) return {};
  const paths = imageUrls.map(photoPath);
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
  if (error) console.warn('Could not open the photos:', error.message);
  const found: Record<string, PhotoSource> = {};
  imageUrls.forEach((url, i) => {
    const link = data?.[i]?.signedUrl;
    if (link) found[url] = { uri: link, cacheKey: paths[i] };
  });
  return found;
}

/** Null when today's files are used up. */
export async function uploadPhoto(userId: string, poolId: string, base64: string): Promise<string | null> {
  const path = `${userId}/${poolId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, decode(base64), { contentType: 'image/jpeg', upsert: false });
  // The only rule a photo in your own folder can break is the daily limit.
  if (error && /row-level security/i.test(error.message)) return null;
  if (error) throw error;
  return path;
}
