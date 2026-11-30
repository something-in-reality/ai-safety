// Phase membership along the timing axis: each timing belongs to one phase.

import type { Phase } from './model';

export const smoothstep = (x: number): number => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

/** Index of the phase that holds timing `t`: the last one starting at or before it. */
export const phaseAt = (phases: Phase[], t: number): number => Math.max(0, phases.findLastIndex((phase) => phase.from <= t));

/** Weight of phase `index` at timing `t`: 1 inside the phase, 0 outside. */
export const phaseWeight = (phases: Phase[], index: number, t: number): number => (phaseAt(phases, t) === index ? 1 : 0);

/** A blend between showing all phases and focusing each phase. Shares sum to 1. */
export interface Focus {
  all: number;
  phases: number[];
}

/** Full focus on phase `index`, or on all phases for null. */
export const focusOn = (phases: Phase[], index: number | null): Focus => ({
  all: index === null ? 1 : 0,
  phases: phases.map((_, i) => (i === index ? 1 : 0)),
});

/** Emphasis of content at `t`: 1 with all phases shown, else the focused phases' weights by their shares. */
export const focusWeight = (phases: Phase[], focus: Focus, t: number): number =>
  focus.phases.reduce((sum, share, index) => sum + share * phaseWeight(phases, index, t), focus.all);

/** Share of the focus on the phase holding `t` and the phases after it: 0 with all phases shown. */
export const focusReached = (phases: Phase[], focus: Focus, t: number): number =>
  focus.phases.reduce((sum, share, index) => sum + (phaseAt(phases, t) <= index ? share : 0), 0);
