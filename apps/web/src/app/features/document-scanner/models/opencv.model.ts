/**
 * The small part of the OpenCV.js API this feature uses.
 * OpenCV.js ships without typings; extend this as more of it is needed.
 */
export interface CvMat {
  readonly data32S: Int32Array;
  delete(): void;
}

export interface CvMatConstructor {
  new (): CvMat;
}

export interface OpenCv {
  Mat: CvMatConstructor;
  COLOR_RGBA2GRAY: number;
  ADAPTIVE_THRESH_GAUSSIAN_C: number;
  THRESH_BINARY: number;
  imread(source: HTMLCanvasElement | HTMLImageElement): CvMat;
  imshow(target: HTMLCanvasElement, mat: CvMat): void;
  cvtColor(source: CvMat, target: CvMat, code: number): void;
  adaptiveThreshold(
    source: CvMat,
    target: CvMat,
    maxValue: number,
    adaptiveMethod: number,
    thresholdType: number,
    blockSize: number,
    offset: number,
  ): void;
  onRuntimeInitialized?: () => void;
}
