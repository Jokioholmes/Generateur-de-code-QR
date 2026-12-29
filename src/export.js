function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error('Le fichier n’a pas pu être lu.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Le fichier image n’a pas pu être créé.'));
    }, 'image/png');
  });
}

// Renvoie true quand le partage natif Android a été ouvert.
export async function deliverFile(blob, filename, isNativeShell) {
  if (isNativeShell) {
    // La WebView Android gère mal les téléchargements de blobs.
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const file = await Filesystem.writeFile({
      path: filename,
      data: await blobToBase64(blob),
      directory: Directory.Cache,
    });
    await Share.share({
      title: 'QR Atelier',
      text: 'Votre QR code est prêt.',
      url: file.uri,
      dialogTitle: 'Enregistrer ou partager le QR code',
    });
    return true;
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return false;
}
