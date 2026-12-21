import { Quad } from '../models';
import { clampPoint, coversEnough, fullImageQuad, quadArea, quadOutputSize, scaleQuad } from './quad.utils';

describe('quad utils', () => {
  const skewed: Quad = {
    topLeft: { x: 10, y: 10 },
    topRight: { x: 110, y: 20 },
    bottomRight: { x: 100, y: 210 },
    bottomLeft: { x: 20, y: 200 },
  };

  it('covers the whole image with fullImageQuad', () => {
    expect(fullImageQuad({ width: 40, height: 30 })).toEqual({
      topLeft: { x: 0, y: 0 },
      topRight: { x: 40, y: 0 },
      bottomRight: { x: 40, y: 30 },
      bottomLeft: { x: 0, y: 30 },
    });
  });

  it('sizes the flattened page from the longest opposite edges', () => {
    expect(quadOutputSize(fullImageQuad({ width: 40, height: 30 }))).toEqual({ width: 40, height: 30 });
    expect(quadOutputSize(skewed)).toEqual({ width: 100, height: 190 });
  });

  it('computes the area of a quad', () => {
    expect(quadArea(fullImageQuad({ width: 40, height: 30 }))).toBe(1200);
  });

  it('rejects quads that cover too little of the image', () => {
    const image = { width: 1000, height: 1000 };
    expect(coversEnough(skewed, image, 0.1)).toBe(false);
    expect(coversEnough(scaleQuad(skewed, 5), image, 0.1)).toBe(true);
  });

  it('scales every corner', () => {
    expect(scaleQuad(skewed, 2).bottomRight).toEqual({ x: 200, y: 420 });
  });

  it('clamps points into the image', () => {
    expect(clampPoint({ x: -5, y: 50 }, { width: 40, height: 30 })).toEqual({ x: 0, y: 30 });
  });
});
