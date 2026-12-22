import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export async function exportBackup(contents: string, fileName: string): Promise<void> {
  if (!FileSystem.cacheDirectory) throw new Error('O armazenamento temporário não está disponível.');
  const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(fileUri, contents, { encoding: FileSystem.EncodingType.UTF8 });
  if (!await Sharing.isAvailableAsync()) throw new Error('Compartilhamento de arquivos indisponível neste dispositivo.');
  await Sharing.shareAsync(fileUri, { mimeType: 'application/json', dialogTitle: 'Exportar dados Sherex GYM' });
}

export async function importBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/json'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  return FileSystem.readAsStringAsync(result.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 });
}
