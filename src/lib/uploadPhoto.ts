// Browser only. Shared by the request form and the profile photo.

const MAX_SIDE = 1600;

// Redraws the photo before it leaves the device: this drops its metadata (phone photos
// can carry the GPS position of someone's home) and keeps it far below the 4.5 MB that
// Vercel accepts per request.
async function shrinkPhoto(file: File): Promise<File> {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    // JPEG has no transparency: without this, transparent areas turn black.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('Could not encode the photo');
    return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}

export async function uploadPhoto(file: File, locale: string): Promise<{ url: string } | { error: string }> {
    const pt = locale === 'pt';

    let photo: File;
    try {
        photo = await shrinkPhoto(file);
    } catch {
        return { error: pt ? 'Não conseguimos abrir esta foto. Usa JPG, PNG ou WebP.' : 'We could not open this photo. Use JPG, PNG or WebP.' };
    }

    try {
        const body = new FormData();
        body.append('file', photo);
        const res = await fetch('/api/upload', { method: 'POST', body });
        if (res.ok) return { url: (await res.json()).url };
        if (res.status === 401) {
            return { error: pt ? 'A tua sessão terminou. Inicia sessão outra vez.' : 'Your session has ended. Please log in again.' };
        }
        if (res.status === 429) {
            return { error: pt ? 'Enviaste muitas fotos seguidas. Tenta mais tarde.' : 'Too many photos in a row. Please try again later.' };
        }
    } catch {
        // network failure: same message as a server failure, below
    }
    return { error: pt ? 'Não foi possível enviar a foto. Tenta outra vez.' : 'Could not upload the photo. Please try again.' };
}
