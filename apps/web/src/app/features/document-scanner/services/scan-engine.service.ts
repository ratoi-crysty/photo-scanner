import { inject, Injectable } from '@angular/core';
import Jscanify, { JscanifyCornerPoints, JscanifyCornerPointsComplete } from 'jscanify/client';
import { CvMat, OpenCv, QuarterTurns, Quad, ScanFilter, Size } from '../models';
import { rotateCanvas, scaleCanvas } from '../utils/canvas.utils';
import { coversEnough, quadOutputSize, scaleQuad } from '../utils/quad.utils';
import { OpenCvLoaderService, OpenCvRuntime } from './opencv-loader.service';

/** Edge detection runs on a downscaled copy: much faster, and as accurate for a document outline. */
const DETECTION_MAX_SIDE = 1000;
/** A "document" smaller than this share of the photo is almost always noise. */
const MIN_DOCUMENT_AREA_RATIO = 0.1;

export interface RenderOptions {
  filter: ScanFilter;
  rotation: QuarterTurns;
}

function toQuad(corners: JscanifyCornerPoints): Quad | undefined {
  const { topLeftCorner, topRightCorner, bottomRightCorner, bottomLeftCorner }: JscanifyCornerPoints = corners;
  if (!topLeftCorner || !topRightCorner || !bottomRightCorner || !bottomLeftCorner) {
    return undefined;
  }
  return { topLeft: topLeftCorner, topRight: topRightCorner, bottomRight: bottomRightCorner, bottomLeft: bottomLeftCorner };
}

function toCornerPoints(quad: Quad): JscanifyCornerPointsComplete {
  return {
    topLeftCorner: quad.topLeft,
    topRightCorner: quad.topRight,
    bottomRightCorner: quad.bottomRight,
    bottomLeftCorner: quad.bottomLeft,
  };
}

/** Odd block size for adaptive thresholding, proportional to the page size. */
function thresholdBlockSize(canvas: HTMLCanvasElement): number {
  const size: number = Math.max(15, Math.round(Math.max(canvas.width, canvas.height) / 40));
  return size % 2 === 0 ? size + 1 : size;
}

/**
 * Everything the scanner does with pixels. The only place that knows about
 * jscanify and OpenCV: it loads them on first use and frees OpenCV memory.
 * All coordinates are in the given image's pixels.
 */
@Injectable({ providedIn: 'root' })
export class ScanEngineService {
  private readonly openCv: OpenCvLoaderService = inject(OpenCvLoaderService);
  private readonly scanner: Jscanify = new Jscanify();

  /** Finds the document outline, or `undefined` when nothing plausible is found. */
  async detectDocument(image: HTMLCanvasElement): Promise<Quad | undefined> {
    const { cv }: OpenCvRuntime = await this.openCv.load();
    const factor: number = Math.min(1, DETECTION_MAX_SIDE / Math.max(image.width, image.height));
    const mat: CvMat = cv.imread(scaleCanvas(image, factor));
    const contour: CvMat | null = this.scanner.findPaperContour(mat);
    try {
      if (contour === null) {
        return undefined;
      }
      const found: Quad | undefined = toQuad(this.scanner.getCornerPoints(contour));
      if (found === undefined) {
        return undefined;
      }
      const quad: Quad = scaleQuad(found, 1 / factor);
      return coversEnough(quad, image, MIN_DOCUMENT_AREA_RATIO) ? quad : undefined;
    } finally {
      mat.delete();
      contour?.delete();
    }
  }

  /** Cuts the quad out of the image and flattens its perspective. */
  async extractDocument(image: HTMLCanvasElement, quad: Quad): Promise<HTMLCanvasElement> {
    await this.openCv.load();
    const { width, height }: Size = quadOutputSize(quad);
    return this.scanner.extractPaper(image, width, height, toCornerPoints(quad));
  }

  /** Applies a filter and rotation to an extracted document. Never modifies `page`. */
  async renderDocument(page: HTMLCanvasElement, options: RenderOptions): Promise<HTMLCanvasElement> {
    const filtered: HTMLCanvasElement =
      options.filter === 'original' ? page : this.applyFilter((await this.openCv.load()).cv, page, options.filter);
    return rotateCanvas(filtered, options.rotation);
  }

  private applyFilter(cv: OpenCv, page: HTMLCanvasElement, filter: Exclude<ScanFilter, 'original'>): HTMLCanvasElement {
    const source: CvMat = cv.imread(page);
    const gray: CvMat = new cv.Mat();
    const binary: CvMat = new cv.Mat();
    try {
      cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY);
      const output: HTMLCanvasElement = document.createElement('canvas');
      if (filter === 'grayscale') {
        cv.imshow(output, gray);
      } else {
        cv.adaptiveThreshold(
          gray,
          binary,
          255,
          cv.ADAPTIVE_THRESH_GAUSSIAN_C,
          cv.THRESH_BINARY,
          thresholdBlockSize(page),
          10,
        );
        cv.imshow(output, binary);
      }
      return output;
    } finally {
      source.delete();
      gray.delete();
      binary.delete();
    }
  }
}
