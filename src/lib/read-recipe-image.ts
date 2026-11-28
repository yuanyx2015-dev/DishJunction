import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import { extractTextFromImage } from 'expo-text-extractor';

export async function textFromImageUri(uri: string): Promise<string> {
  const lines = await extractTextFromImage(uri);
  return lines.map((line) => line.trim()).filter(Boolean).join('\n');
}

export async function textFromClipboardImage(): Promise<string | null> {
  const image = await Clipboard.getImageAsync({ format: 'png' });
  if (!image?.data) {
    return null;
  }

  const marker = 'base64,';
  const start = image.data.indexOf(marker);
  const base64 = start === -1 ? image.data : image.data.slice(start + marker.length);
  const file = new File(Paths.cache, `recipe-paste-${Date.now()}.png`);
  file.create();
  try {
    await file.write(base64, { encoding: 'base64' });
    return await textFromImageUri(file.uri);
  } finally {
    if (file.exists) {
      file.delete();
    }
  }
}
