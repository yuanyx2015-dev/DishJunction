import { Directory, File, Paths } from 'expo-file-system';

import { createId } from '@/lib/ids';

export async function storeRecipePhoto(sourceUri: string): Promise<string> {
  if (sourceUri.includes('/recipe-photos/')) {
    return sourceUri;
  }
  const folder = new Directory(Paths.document, 'recipe-photos');
  if (!folder.exists) {
    folder.create({ intermediates: true, idempotent: true });
  }
  const cleaned = sourceUri.split('?')[0];
  const match = cleaned.match(/\.([a-zA-Z0-9]+)$/);
  const extension = match ? match[1].toLowerCase() : 'jpg';
  const destination = new File(folder, `${createId()}.${extension}`);
  await new File(sourceUri).copy(destination);
  return destination.uri;
}
