import * as FileSystem from 'expo-file-system/legacy';

const mediaDirectory = `${FileSystem.documentDirectory}exercise-media/`;

async function ensureMediaDirectory(): Promise<void> {
  const info = await FileSystem.getInfoAsync(mediaDirectory);
  if (!info.exists) await FileSystem.makeDirectoryAsync(mediaDirectory, { intermediates: true });
}

function safeExtension(fileName: string): string {
  const extension = fileName.match(/\.(gif|png|jpe?g|webp)$/i)?.[0].toLowerCase();
  return extension ?? '.img';
}

export async function persistExerciseMedia(sourceUri: string, fileName: string): Promise<string> {
  await ensureMediaDirectory();
  const destination = `${mediaDirectory}${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExtension(fileName)}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destination });
  return destination;
}

export async function readExerciseMediaAsBase64(uri: string): Promise<string | null> {
  if (!uri.startsWith('file://') || !uri.includes('/exercise-media/')) return null;
  return FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
}

export async function restoreExerciseMedia(base64: string, fileName: string): Promise<string> {
  await ensureMediaDirectory();
  const destination = `${mediaDirectory}${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExtension(fileName)}`;
  await FileSystem.writeAsStringAsync(destination, base64, { encoding: FileSystem.EncodingType.Base64 });
  return destination;
}
