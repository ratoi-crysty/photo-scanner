// jscanify ships without typings. Its browser build expects OpenCV.js on `window.cv`.
declare module 'jscanify/client' {
  type CvMat = import('../models/opencv.model').CvMat;

  export interface JscanifyPoint {
    x: number;
    y: number;
  }

  /** A corner is missing when the contour has no point in that quadrant. */
  export interface JscanifyCornerPoints {
    topLeftCorner?: JscanifyPoint;
    topRightCorner?: JscanifyPoint;
    bottomLeftCorner?: JscanifyPoint;
    bottomRightCorner?: JscanifyPoint;
  }

  export interface JscanifyCornerPointsComplete {
    topLeftCorner: JscanifyPoint;
    topRightCorner: JscanifyPoint;
    bottomLeftCorner: JscanifyPoint;
    bottomRightCorner: JscanifyPoint;
  }

  export default class Jscanify {
    /** Returns the largest contour, or `null`. The caller owns (and must delete) the result. */
    findPaperContour(image: CvMat): CvMat | null;
    getCornerPoints(contour: CvMat): JscanifyCornerPoints;
    extractPaper(
      image: HTMLCanvasElement | HTMLImageElement,
      resultWidth: number,
      resultHeight: number,
      cornerPoints: JscanifyCornerPointsComplete,
    ): HTMLCanvasElement;
  }
}
