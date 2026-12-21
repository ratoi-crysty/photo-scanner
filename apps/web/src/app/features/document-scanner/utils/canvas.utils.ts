import { QuarterTurns, Size } from '../models';

function createCanvas(size: Size): HTMLCanvasElement {
  const canvas: HTMLCanvasElement = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  return canvas;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  // OpenCV reads pixels back with getImageData; this keeps those reads fast.
  const context: CanvasRenderingContext2D | null = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) {
    throw new Error('Canvas 2D context is not available.');
  }
  return context;
}

/**
 * Decodes an image file into a canvas, honouring EXIF orientation and shrinking it
 * so its longer side is at most `maxSide` pixels.
 */
export async function decodeImage(blob: Blob, maxSide: number): Promise<HTMLCanvasElement> {
  const bitmap: ImageBitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
  try {
    const scale: number = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas: HTMLCanvasElement = createCanvas({
      width: Math.round(bitmap.width * scale),
      height: Math.round(bitmap.height * scale),
    });
    context2d(canvas).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    bitmap.close();
  }
}

/** Returns a copy scaled by `factor`, or the source itself when `factor` is 1. */
export function scaleCanvas(source: HTMLCanvasElement, factor: number): HTMLCanvasElement {
  if (factor === 1) {
    return source;
  }
  const canvas: HTMLCanvasElement = createCanvas({
    width: Math.max(1, Math.round(source.width * factor)),
    height: Math.max(1, Math.round(source.height * factor)),
  });
  context2d(canvas).drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Returns a copy rotated clockwise, or the source itself for 0 turns. */
export function rotateCanvas(source: HTMLCanvasElement, turns: QuarterTurns): HTMLCanvasElement {
  if (turns === 0) {
    return source;
  }
  const sideways: boolean = turns % 2 === 1;
  const canvas: HTMLCanvasElement = createCanvas({
    width: sideways ? source.height : source.width,
    height: sideways ? source.width : source.height,
  });
  const context: CanvasRenderingContext2D = context2d(canvas);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((turns * Math.PI) / 2);
  context.drawImage(source, -source.width / 2, -source.height / 2);
  return canvas;
}

export function copyCanvasInto(source: HTMLCanvasElement, target: HTMLCanvasElement): void {
  target.width = source.width;
  target.height = source.height;
  context2d(target).drawImage(source, 0, 0);
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise<Blob>((resolve: (blob: Blob) => void, reject: (error: Error) => void): void => {
    canvas.toBlob(
      (blob: Blob | null): void => {
        if (blob === null) {
          reject(new Error('Could not encode the image.'));
        } else {
          resolve(blob);
        }
      },
      type,
      quality,
    );
  });
}
