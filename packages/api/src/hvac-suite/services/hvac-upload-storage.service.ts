import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join, resolve } from 'path';
import { pipeline } from 'stream/promises';
import { randomBytes } from 'crypto';
import sharp from 'sharp';
import { assertSafeStoredName, detectUploadKind, maxUploadBytes } from '../upload-magic.util';

@Injectable()
export class HvacUploadStorageService {
  private resolveRoot(): string {
    const raw = process.env.HVAC_SUITE_UPLOAD_DIR;
    if (!raw?.trim()) {
      throw new InternalServerErrorException('HVAC_SUITE_UPLOAD_DIR is not configured');
    }
    return resolve(raw.trim());
  }

  tenantDir(tenantId: string) {
    return join(this.resolveRoot(), tenantId);
  }

  filePath(tenantId: string, storedName: string) {
    assertSafeStoredName(storedName);
    const path = join(this.tenantDir(tenantId), storedName);
    const root = this.resolveRoot();
    if (!path.startsWith(root)) {
      throw new BadRequestException('Invalid file path');
    }
    return path;
  }

  randomName(ext: string) {
    return `${randomBytes(24).toString('hex')}.${ext}`;
  }

  async saveJobUpload(
    tenantId: string,
    buffer: Buffer,
  ): Promise<{
    storedName: string;
    thumbStoredName?: string;
    kind: 'IMAGE' | 'PDF';
    mimeType: string;
    byteSize: number;
    width?: number;
    height?: number;
  }> {
    if (buffer.length > maxUploadBytes()) {
      throw new BadRequestException('File exceeds maximum upload size (8 MB)');
    }
    const detected = detectUploadKind(buffer);
    if (!detected) {
      throw new BadRequestException('Unsupported file type. Allowed: JPEG, PNG, WebP, PDF.');
    }

    await fs.mkdir(this.tenantDir(tenantId), { recursive: true });

    if (detected.kind === 'PDF') {
      const storedName = this.randomName('pdf');
      await fs.writeFile(this.filePath(tenantId, storedName), buffer);
      return {
        storedName,
        kind: 'PDF',
        mimeType: detected.mimeType,
        byteSize: buffer.length,
      };
    }

    let image = sharp(buffer, { failOn: 'none' }).rotate();
    const meta = await image.metadata();
    const format = `${meta.format ?? ''}`;
    if (format === 'heif' || format === 'heic') {
      try {
        image = sharp(buffer).rotate().jpeg({ quality: 88 });
      } catch {
        throw new BadRequestException('Could not convert HEIC image safely');
      }
    }

    const processed = await image
      .withMetadata({ exif: {} })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });

    const storedName = this.randomName('jpg');
    await fs.writeFile(this.filePath(tenantId, storedName), processed.data);

    const thumb = await sharp(processed.data)
      .resize(320, 320, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();
    const thumbStoredName = this.randomName('jpg');
    await fs.writeFile(this.filePath(tenantId, thumbStoredName), thumb);

    return {
      storedName,
      thumbStoredName,
      kind: 'IMAGE',
      mimeType: 'image/jpeg',
      byteSize: processed.data.length,
      width: processed.info.width ?? meta.width ?? undefined,
      height: processed.info.height ?? meta.height ?? undefined,
    };
  }

  async readFile(tenantId: string, storedName: string): Promise<Buffer> {
    return fs.readFile(this.filePath(tenantId, storedName));
  }

  async streamFile(tenantId: string, storedName: string, dest: NodeJS.WritableStream) {
    const { createReadStream } = await import('fs');
    await pipeline(createReadStream(this.filePath(tenantId, storedName)), dest);
  }
}