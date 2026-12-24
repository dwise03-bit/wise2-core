import { BadRequestException } from '@nestjs/common';

const MAX_SIGNATURE_BYTES = 500 * 1024;

export function validateSignaturePng(input: string): string {
  if (!input?.trim()) {
    throw new BadRequestException('Signature is required');
  }
  let raw = input.trim();
  if (raw.startsWith('data:image/png;base64,')) {
    raw = raw.slice('data:image/png;base64,'.length);
  }
  let buf: Buffer;
  try {
    buf = Buffer.from(raw, 'base64');
  } catch {
    throw new BadRequestException('Signature must be base64 PNG or data URL');
  }
  if (buf.length > MAX_SIGNATURE_BYTES) {
    throw new BadRequestException('Signature exceeds 500KB limit');
  }
  const pngHeader = buf.subarray(0, 8);
  const expected = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (pngHeader.length !== 8 || !pngHeader.equals(expected)) {
    throw new BadRequestException('Signature must be image/png');
  }
  return raw;
}