import { REGION, REGION_PNG_STEP, type RegionId } from '@/lib/garments/categories';

const MAX_REGION = REGION.shoe;

function drawingContext(width: number, height: number) {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true });
}

/** Loads parts.png and returns a lookup from garment pixel to region id. */
export async function loadRegionSampler(url: string): Promise<(x: number, y: number) => RegionId> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load parts image (${response.status})`);
  const bitmap = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  const { width, height } = bitmap;
  const context = drawingContext(width, height);
  if (!context) throw new Error('2D canvas is not available');
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const pixels = context.getImageData(0, 0, width, height).data;

  return (x, y) => {
    const px = Math.min(width - 1, Math.max(0, Math.round(x)));
    const py = Math.min(height - 1, Math.max(0, Math.round(y)));
    const id = Math.round(pixels[(py * width + px) * 4] / REGION_PNG_STEP);
    return Math.min(MAX_REGION, Math.max(0, id)) as RegionId;
  };
}
