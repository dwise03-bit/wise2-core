import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

const TTL_MS = 10 * 60 * 1000;

export interface PlaybackBlob {
  id: string;
  data: Buffer;
  contentType: string;
  expiresAt: number;
}

@Injectable()
export class TtsPlaybackStore {
  private readonly blobs = new Map<string, PlaybackBlob>();

  store(data: Buffer, contentType = 'audio/wav'): string {
    this.sweep();
    const id = randomBytes(12).toString('hex');
    this.blobs.set(id, { id, data, contentType, expiresAt: Date.now() + TTL_MS });
    return id;
  }

  get(id: string): PlaybackBlob | undefined {
    this.sweep();
    return this.blobs.get(id);
  }

  private sweep(): void {
    const now = Date.now();
    for (const [id, blob] of this.blobs) {
      if (blob.expiresAt <= now) this.blobs.delete(id);
    }
  }
}