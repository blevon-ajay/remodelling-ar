import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as Sharing from 'expo-sharing';

/**
 * Saves a rendered design (a JPEG data URL from the engine) to the Photos app.
 * If Photos access is refused, the share sheet opens instead so it can go to
 * Messages, Mail, AirDrop or Files.
 */
export async function savePicture(dataUrl: string, share = false): Promise<'saved' | 'shared' | 'failed'> {
  const b64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');
  const file = new File(Paths.cache, `remodel-design-${Date.now()}.jpg`);
  await file.write(b64, { encoding: 'base64' });
  if (!share) {
    try {
      const p = await MediaLibrary.requestPermissionsAsync(true);
      if (p.granted) {
        await MediaLibrary.saveToLibraryAsync(file.uri);
        return 'saved';
      }
    } catch {
      // fall through to the share sheet
    }
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle: 'Share your design' });
    return 'shared';
  }
  return 'failed';
}
