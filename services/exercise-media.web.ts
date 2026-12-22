function mediaType(fileName: string): string {
  const extension = fileName.match(/\.(gif|png|jpe?g|webp)$/i)?.[1]?.toLowerCase();
  if (extension === 'gif') return 'image/gif';
  if (extension === 'png') return 'image/png';
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'webp') return 'image/webp';
  return 'application/octet-stream';
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Não foi possível ler a imagem selecionada.'));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Não foi possível ler a imagem selecionada.'));
    reader.readAsDataURL(blob);
  });
}

export async function persistExerciseMedia(sourceUri: string, fileName: string): Promise<string> {
  const response = await fetch(sourceUri);
  if (!response.ok) throw new Error('Não foi possível abrir a imagem selecionada.');
  const blob = await response.blob();
  return readAsDataUrl(blob.type ? blob : new Blob([blob], { type: mediaType(fileName) }));
}

export async function readExerciseMediaAsBase64(uri: string): Promise<string | null> {
  if (!uri.startsWith('data:')) return null;
  const separator = uri.indexOf(',');
  if (separator < 0 || !uri.slice(0, separator).includes(';base64')) {
    throw new Error('O formato da imagem personalizada não é válido.');
  }
  return uri.slice(separator + 1);
}

export async function restoreExerciseMedia(base64: string, fileName: string): Promise<string> {
  return `data:${mediaType(fileName)};base64,${base64}`;
}
