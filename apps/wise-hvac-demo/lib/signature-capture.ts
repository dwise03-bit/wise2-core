/** Render a typed name onto a canvas so the API receives a PNG like a drawn signature. */
export function typedSignatureDataUrl(name: string, width = 560, height = 80): string {
  if (typeof document === 'undefined') {
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas.toDataURL('image/png');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#050607';
  ctx.font = '32px Georgia, serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.trim(), 16, height / 2);
  return canvas.toDataURL('image/png');
}

export function canvasHasInk(canvas: HTMLCanvasElement | null): boolean {
  if (!canvas) return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 0 && data[i - 1] < 250) return true;
  }
  return false;
}