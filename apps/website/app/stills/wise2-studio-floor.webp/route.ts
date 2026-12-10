import { STUDIO_FLOOR_WEBP_B64 } from './asset';

export const dynamic = 'force-static';

const BYTES = Buffer.from(STUDIO_FLOOR_WEBP_B64, 'base64');

export function GET() {
  return new Response(BYTES, {
    headers: {
      'Content-Type': 'image/webp',
      'Content-Length': String(BYTES.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
