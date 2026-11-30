// Cloud outline: a superellipse around a cluster's text, the same regular shape for every cluster.

import { curveCatmullRomClosed, line } from 'd3-shape';
import type { Box } from './placement';

/** Exponent of the superellipse: 2 is an ellipse, larger is squarer. */
const SQUARENESS = 3;
/** Points sampled round the outline. */
const SAMPLES = 64;

/** Bounding box of the superellipse through the corners of the bounding box of `points` grown by `pad`. */
export function extent(points: [number, number][], pad: number): Box {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs) - pad, Math.max(...xs) + pad, Math.min(...ys) - pad, Math.max(...ys) + pad];
  // Semi-axes at which the grown box's corners lie on the curve.
  const grow = 2 ** (1 / SQUARENESS);
  const [a, b] = [((x1 - x0) / 2) * grow, ((y1 - y0) / 2) * grow];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  return { x0: cx - a, y0: cy - b, x1: cx + a, y1: cy + b };
}

/** SVG path of the superellipse inscribed in `box`. */
export function blob({ x0, y0, x1, y1 }: Box): string {
  const [a, b] = [(x1 - x0) / 2, (y1 - y0) / 2];
  const ring = Array.from({ length: SAMPLES }, (_, k): [number, number] => {
    const angle = (2 * Math.PI * k) / SAMPLES;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return [
      (x0 + x1) / 2 + a * Math.sign(c) * Math.abs(c) ** (2 / SQUARENESS),
      (y0 + y1) / 2 + b * Math.sign(s) * Math.abs(s) ** (2 / SQUARENESS),
    ];
  });
  return line().curve(curveCatmullRomClosed)(ring)!;
}
