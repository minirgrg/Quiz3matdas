import { evaluatePolynomial, type DerivativeResult, type PiecewiseResult } from './engine';

export type GraphPoint = {
  x: number;
  f?: number | null;
  df?: number | null;
  left?: number | null;
  right?: number | null;
};
const SAMPLES = 500;

function sampleXs(min: number, max: number, breaks: number[]): number[] {
  const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => min + ((max - min) * i) / SAMPLES);
  for (const point of breaks) if (point >= min && point <= max) xs.push(point);
  return [...new Set(xs)].sort((a, b) => a - b);
}

export function derivativeGraph(result: DerivativeResult, min: number, max: number): GraphPoint[] {
  return sampleXs(
    min,
    max,
    result.roots.map((r) => r.value),
  ).map((x) => ({ x, f: result.evaluate(x), df: result.evaluateDerivative(x) }));
}

export function piecewiseGraph(result: PiecewiseResult, min: number, max: number): GraphPoint[] {
  const a = result.a.valueOf();
  return sampleXs(min, max, [a]).map((x) => ({
    x,
    // Include the left limit at a so the line reaches its open endpoint.
    left: x <= a ? evaluatePolynomial(result.left, x) : null,
    right: x >= a ? evaluatePolynomial(result.right, x) : null,
  }));
}

export function graphExtent(points: GraphPoint[], keys: (keyof GraphPoint)[]): [number, number] {
  const values = points
    .flatMap((p) => keys.map((key) => p[key]))
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (!values.length) return [-5, 5];
  const sorted = values.map(Math.abs).sort((a, b) => a - b);
  const bound = Math.max(2, (sorted[Math.floor((sorted.length - 1) * 0.94)] || 1) * 1.25);
  const min = Math.max(-bound, Math.min(0, ...values));
  const max = Math.min(bound, Math.max(0, ...values));
  const padding = Math.max(0.5, (max - min) * 0.1);
  return [min - padding, max + padding];
}
