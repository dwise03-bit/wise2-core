export type DetectedUpload = {
  kind: 'IMAGE' | 'PDF';
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
};

const MAX_BYTES = 8 * 1024 * 1024;

export function maxUploadBytes() {
  return MAX_BYTES;
}

export function detectUploadKind(buffer: Buffer): DetectedUpload | null {
  if (buffer.length < 12) return null;
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { kind: 'IMAGE', mimeType: 'image/jpeg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { kind: 'IMAGE', mimeType: 'image/png' };
  }
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return { kind: 'IMAGE', mimeType: 'image/webp' };
  }
  if (buffer.toString('ascii', 0, 4) === '%PDF') {
    return { kind: 'PDF', mimeType: 'application/pdf' };
  }
  return null;
}

export function assertSafeStoredName(name: string): void {
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
    throw new Error('Invalid stored file name');
  }
}