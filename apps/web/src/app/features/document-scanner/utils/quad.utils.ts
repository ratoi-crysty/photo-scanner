import { Point, Quad, Size } from '../models';

/** A quad that covers the whole image. */
export function fullImageQuad(size: Size): Quad {
  return {
    topLeft: { x: 0, y: 0 },
    topRight: { x: size.width, y: 0 },
    bottomRight: { x: size.width, y: size.height },
    bottomLeft: { x: 0, y: size.height },
  };
}

export function scaleQuad(quad: Quad, factor: number): Quad {
  const scale = (point: Point): Point => ({ x: point.x * factor, y: point.y * factor });
  return {
    topLeft: scale(quad.topLeft),
    topRight: scale(quad.topRight),
    bottomRight: scale(quad.bottomRight),
    bottomLeft: scale(quad.bottomLeft),
  };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Size of the flattened document: the longer of each pair of opposite edges. */
export function quadOutputSize(quad: Quad): Size {
  const width: number = Math.max(distance(quad.topLeft, quad.topRight), distance(quad.bottomLeft, quad.bottomRight));
  const height: number = Math.max(distance(quad.topLeft, quad.bottomLeft), distance(quad.topRight, quad.bottomRight));
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
}

/** Area of the quad (shoelace formula); corners must be in drawing order. */
export function quadArea(quad: Quad): number {
  const points: Point[] = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
  let twiceArea = 0;
  for (let i = 0; i < points.length; i++) {
    const current: Point = points[i];
    const next: Point = points[(i + 1) % points.length];
    twiceArea += current.x * next.y - next.x * current.y;
  }
  return Math.abs(twiceArea) / 2;
}

/** True when the quad covers at least `minAreaRatio` of the image. */
export function coversEnough(quad: Quad, image: Size, minAreaRatio: number): boolean {
  return quadArea(quad) >= image.width * image.height * minAreaRatio;
}

export function clampPoint(point: Point, bounds: Size): Point {
  return {
    x: Math.min(bounds.width, Math.max(0, point.x)),
    y: Math.min(bounds.height, Math.max(0, point.y)),
  };
}
