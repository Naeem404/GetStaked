import type { PhotoSource } from './photos';

export type Saved = 'saved' | 'blocked';

/** In the web preview, each photo is downloaded. */
export async function savePhotos(photos: PhotoSource[]): Promise<Saved> {
  for (const [i, { uri }] of photos.entries()) {
    const answer = await fetch(uri);
    if (!answer.ok) throw new Error('That photo can’t be opened any more');
    const url = URL.createObjectURL(await answer.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = `get-staked-${i + 1}.jpg`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return 'saved';
}
