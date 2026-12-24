import { Directory, File, Paths } from 'expo-file-system';
import { requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library';
import type { PhotoSource } from './photos';
import type { Saved } from './save-photos';

/** Puts photos in the phone's own library. Asks for permission to add, not to look. */
export async function savePhotos(photos: PhotoSource[]): Promise<Saved> {
  const { granted } = await requestPermissionsAsync(true);
  if (!granted) return 'blocked';
  const folder = new Directory(Paths.cache, `save-${Date.now()}`);
  folder.create();
  try {
    for (const [i, { uri }] of photos.entries()) {
      const file = await File.downloadFileAsync(uri, new File(folder, `get-staked-${i + 1}.jpg`));
      await saveToLibraryAsync(file.uri);
    }
  } finally {
    folder.delete();
  }
  return 'saved';
}
