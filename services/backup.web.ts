import * as DocumentPicker from 'expo-document-picker';

export async function exportBackup(contents: string, fileName: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/json'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;

  const file = result.assets[0].file;
  if (!file) throw new Error('Não foi possível ler o arquivo selecionado.');
  return file.text();
}
