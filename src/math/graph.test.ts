import { describe, expect, it } from 'vitest';
import { calculateDerivative, calculatePiecewise } from './engine';
import { derivativeGraph, graphExtent, piecewiseGraph } from './graph';

describe('sampling grafik', () => {
  it('menyisipkan jeda pada akar penyebut yang tidak berada pada grid sampel', () => {
    const points = derivativeGraph(calculateDerivative('1/(3x-1)', 'quotient'), -5, 5);
    const pole = points.find((p) => p.x === 1 / 3);
    expect(pole).toBeDefined();
    expect(pole?.f).toBeNull();
    expect(pole?.df).toBeNull();
  });
  it('memisahkan cabang saat ada loncatan', () => {
    const points = piecewiseGraph(calculatePiecewise('x^2', 'x^2+1', '1'), -3, 5);
    expect(points.filter((p) => p.x < 1).every((p) => p.right === null)).toBe(true);
    expect(points.filter((p) => p.x > 1).every((p) => p.left === null)).toBe(true);
    expect(points.find((p) => p.x === 1)).toEqual({ x: 1, left: 1, right: 2 });
  });
  it('menjaga rentang y dapat dibaca di dekat asimtot', () => {
    const points = derivativeGraph(calculateDerivative('1/(3x-1)', 'quotient'), -5, 5);
    const [min, max] = graphExtent(points, ['f', 'df']);
    expect(Number.isFinite(min) && Number.isFinite(max)).toBe(true);
    expect(max - min).toBeLessThan(1000);
  });
});
