// Cluster placement on a fixed stage: a free scatter. Each cluster is anchored with its centre at x
// from its timing and y from its effectiveness, then moved the least distance that clears every other
// cluster, at a set share of the largest scale at which all fit. A pure function of sizes, scores and the stage.

import { scaleLinear } from 'd3-scale';
import { Constraint, Solver, Variable } from 'webcola/dist/src/vpsc';

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Size {
  width: number;
  height: number;
}

/** A cluster to place: its size at scale 1, median timing, mean effectiveness, and the index of its phase. */
export interface Item {
  size: Size;
  t: number;
  e: number;
  phase: number;
}

export interface Stage {
  /** Area every cluster stays inside. */
  bounds: Box;
  /** Range of the timing axis, from the data. */
  timings: [number, number];
  /** Least space between any two clusters, at scale 1. */
  gap: number;
  /** Share of the largest scale that fits at which the clusters are placed. */
  fill: number;
  /** Share of each axis spaced linearly by score; the rest is spaced by rank, so anchors spread over the stage. */
  even: number;
  /** Least difference in timing, and in effectiveness, at which two clusters' centres keep their order. */
  keep: { t: number; e: number };
}

export interface Placement {
  /** Scale applied to every cluster's size. */
  scale: number;
  /** Top-left corner of each item, in input order. */
  positions: { x: number; y: number }[];
  /** Knots of the timing axis that anchored the items: stage x of each timing, left to right. */
  axis: { t: number; x: number }[];
}

/** Resolution of the scale search, and the largest scale considered. */
export const STEP = 0.01;
export const MAX_SCALE = 2;
/** Slack allowed when checking a solved layout. */
const TOLERANCE = 1e-4;
/** Weight of a stage edge: it holds still unless the layout cannot fit. */
const FIXED = 1e8;

const mean = (values: number[]): number => values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * Knots of a monotone map from `[lo, hi]` to `[from, to]` that gives each stretch of the axis room in
 * proportion to the `values` in it, blended with a linear spread by the share `even`.
 */
export function spread(values: number[], [lo, hi]: [number, number], [from, to]: [number, number], even: number): { t: number; x: number }[] {
  // Mid-rank: values below `v`, plus half of those at `v`.
  const rank = (v: number) => values.reduce((sum, w) => sum + (w < v ? 1 : w === v ? 0.5 : 0), 0) / values.length;
  const linear = (v: number) => (hi > lo ? (v - lo) / (hi - lo) : 0.5);
  return [...new Set([lo, ...values, hi])]
    .sort((a, b) => a - b)
    .map((v) => ({ t: v, x: from + (even * linear(v) + (1 - even) * rank(v)) * (to - from) }));
}

/** Stage x of timing `t` on the axis through `knots`: piecewise linear, extended along the end segments. */
export const timingScale = (knots: Placement['axis']): ((t: number) => number) =>
  knots.length > 1
    ? scaleLinear()
        .domain(knots.map((k) => k.t))
        .range(knots.map((k) => k.x))
    : () => knots[0]?.x ?? 0;

/**
 * Anchors at `scale`: the timing axis, and each item's centre on it and on the effectiveness axis.
 * Items at one timing share its mid-rank on the axis; their anchors spread either side of it, one rank
 * step apart, the more effective to the left, so they offset rather than stack in a line.
 */
function anchors(items: Item[], { bounds, timings, even }: Stage, scale: number) {
  const width = (mean(items.map((i) => i.size.width)) * scale) / 2;
  const height = (mean(items.map((i) => i.size.height)) * scale) / 2;
  const es = items.map((i) => i.e);
  const across: [number, number] = [bounds.x0 + width, bounds.x1 - width];
  const axis = spread(
    items.map((i) => i.t),
    timings,
    across,
    even,
  );
  const x = timingScale(axis);
  const y = timingScale(spread(es, [Math.min(...es), Math.max(...es)], [bounds.y1 - height, bounds.y0 + height], even));
  const step = ((1 - even) * (across[1] - across[0])) / items.length;
  const offset = (i: number) => {
    const ties = items.flatMap((item, j) => (item.t === items[i]!.t ? [j] : []));
    const before = ties.filter((j) => items[j]!.e > items[i]!.e || (items[j]!.e === items[i]!.e && j < i)).length;
    return (before - (ties.length - 1) / 2) * step;
  };
  return { axis, centres: items.map((item, i) => ({ x: x(item.t) + offset(i), y: y(item.e) })) };
}

/** Most rounds of separating newly overlapping pairs at one scale. */
const ROUNDS = 30;

/**
 * Lays the items out at `scale`, or returns null if they do not fit. Boxes, grown by the gap, start at
 * their anchors. Each overlapping pair is held apart along the axis on which it overlaps less, in the
 * order of their anchors on that axis; both axes are then solved by VPSC for the least movement from the
 * anchors, inside the bounds, with clusters a clear step apart in timing or effectiveness keeping
 * their order and each phase's clusters right of the centres of an earlier phase's. Pairs that come
 * to overlap join, until none do; when the stage is too
 * tight on one axis, a separation on it switches to the other.
 */
export function arrange(items: Item[], stage: Stage, scale: number): Placement | null {
  const { bounds } = stage;
  const half = (stage.gap * scale) / 2;
  const { axis, centres } = anchors(items, stage, scale);
  const sizes = items.map(({ size }) => ({ x: size.width * scale + 2 * half, y: size.height * scale + 2 * half }));
  const at = centres.map((c) => ({ ...c }));
  const overlap = (i: number, j: number, k: 'x' | 'y') => (sizes[i]![k] + sizes[j]![k]) / 2 - Math.abs(at[i]![k] - at[j]![k]);
  const pairs = items.flatMap((_, i) => items.map((_, j) => [i, j] as const).filter(([, j]) => j > i));
  /** Separations held so far: the axis each pair is held apart on, which comes first, and whether it has switched axis. */
  const held = new Map<string, { axis: 'x' | 'y'; first: number; second: number; switched: boolean }>();
  const room = { x: bounds.x1 - bounds.x0, y: bounds.y1 - bounds.y0 };
  const other = (k: 'x' | 'y') => (k === 'x' ? 'y' : 'x');
  /** Which of a pair comes first on axis `k`: by their anchors, so order on each axis follows the scores; ties by current position. */
  const order = (i: number, j: number, k: 'x' | 'y') =>
    (centres[i]![k] - centres[j]![k] || at[i]![k] - at[j]![k]) <= 0 ? { first: i, second: j } : { first: j, second: i };
  const out = (k: 'x' | 'y', i: number) => {
    const [lo, hi] = k === 'x' ? [bounds.x0, bounds.x1] : [bounds.y0, bounds.y1];
    return at[i]![k] - sizes[i]![k] / 2 + half < lo - TOLERANCE || at[i]![k] + sizes[i]![k] / 2 - half > hi + TOLERANCE;
  };
  const inside = () => items.every((_, i) => !out('x', i) && !out('y', i));

  for (let round = 0; round < ROUNDS; round++) {
    const fresh = pairs.filter(([i, j]) => !held.has(`${i} ${j}`) && overlap(i, j, 'x') > TOLERANCE && overlap(i, j, 'y') > TOLERANCE);
    if (fresh.length === 0 && inside()) break;
    for (const [i, j] of fresh) {
      const k = overlap(i, j, 'x') / room.x <= overlap(i, j, 'y') / room.y ? 'x' : 'y';
      held.set(`${i} ${j}`, { axis: k, ...order(i, j, k), switched: false });
    }
    // With nothing new to separate and a box pushed off the stage, the tight separation on the crowded
    // axis that is cheapest on its other axis switches to it, once.
    if (fresh.length === 0) {
      const k = items.some((_, i) => out('x', i)) ? 'x' : 'y';
      const tight = [...held.entries()].filter(([, h]) => h.axis === k && !h.switched && Math.abs(at[h.second]![k] - at[h.first]![k]) - (sizes[h.first]![k] + sizes[h.second]![k]) / 2 < TOLERANCE);
      if (tight.length === 0) break;
      const cost = ([, h]: (typeof tight)[number]) => overlap(h.first, h.second, other(k)) / room[other(k)];
      const [key, h] = tight.reduce((best, entry) => (cost(entry) < cost(best) ? entry : best));
      held.set(key, { axis: other(k), ...order(h.first, h.second, other(k)), switched: true });
    }
    for (const k of ['x', 'y'] as const) {
      const vars = centres.map((c) => new Variable(c[k]));
      const [lo, hi] = k === 'x' ? [bounds.x0, bounds.x1] : [bounds.y0, bounds.y1];
      const walls = [new Variable(lo - half, FIXED), new Variable(hi + half, FIXED)];
      const score = k === 'x' ? 't' : 'e';
      // Up is more effective: on y the higher score comes first.
      const before = (i: number, j: number) => (k === 'x' ? items[j]!.t - items[i]!.t : items[i]!.e - items[j]!.e) >= stage.keep[score];
      const constraints = [
        ...pairs.flatMap(([i, j]) => (before(i, j) ? [new Constraint(vars[i]!, vars[j]!, 0)] : before(j, i) ? [new Constraint(vars[j]!, vars[i]!, 0)] : [])),
        // Across, a cluster of an earlier phase has its centre left of the left edge of every cluster of a later phase.
        ...(k === 'x' ? pairs.flatMap(([i, j]) => (items[i]!.phase === items[j]!.phase ? [] : [items[i]!.phase < items[j]!.phase ? [i, j] : [j, i]])) : []).map(
          ([i, j]) => new Constraint(vars[i]!, vars[j]!, sizes[j]!.x / 2 - half),
        ),
        ...[...held.values()].filter((h) => h.axis === k).map((h) => new Constraint(vars[h.first]!, vars[h.second]!, (sizes[h.first]![k] + sizes[h.second]![k]) / 2)),
        ...sizes.flatMap((size, i) => [new Constraint(walls[0]!, vars[i]!, size[k] / 2), new Constraint(vars[i]!, walls[1]!, size[k] / 2)]),
      ];
      new Solver([...vars, ...walls], constraints).solve();
      vars.forEach((v, i) => (at[i]![k] = v.position()));
    }
  }

  const apart = pairs.every(([i, j]) => overlap(i, j, 'x') <= TOLERANCE || overlap(i, j, 'y') <= TOLERANCE);
  if (!inside() || !apart) return null;
  return { scale, positions: at.map((c, i) => ({ x: c.x - sizes[i]!.x / 2 + half, y: c.y - sizes[i]!.y / 2 + half })), axis };
}

/** Places the items at `stage.fill` of the largest multiple of STEP, up to the scale their total area allows, at which they fit. */
export function place(items: Item[], stage: Stage): Placement {
  const { x0, y0, x1, y1 } = stage.bounds;
  const area = items.reduce((sum, { size }) => sum + (size.width + stage.gap) * (size.height + stage.gap), 0);
  for (let step = Math.floor(Math.min(MAX_SCALE, Math.sqrt(((x1 - x0) * (y1 - y0)) / area)) / STEP); step > 0; step--) {
    const largest = arrange(items, stage, step * STEP);
    if (largest) return arrange(items, stage, largest.scale * stage.fill) ?? largest;
  }
  throw new RangeError('The stage leaves no room for the clusters.');
}
