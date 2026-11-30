// One cluster per category: its actions in timing order and the scores that place it.

import type { Action, Category, Doc } from './model';
import { smoothstep } from './phase';

export interface Cluster {
  category: Category;
  /** In order of timing, ties by effectiveness. */
  actions: Action[];
  /** Median timing. */
  t: number;
  /** Mean effectiveness. */
  e: number;
}

const median = (sorted: number[]): number => {
  const mid = (sorted.length - 1) / 2;
  return (sorted[Math.floor(mid)]! + sorted[Math.ceil(mid)]!) / 2;
};

const mean = (values: number[]): number => values.reduce((sum, v) => sum + v, 0) / values.length;

export const clusters = (doc: Doc): Cluster[] =>
  doc.categories.flatMap((category) => {
    const actions = doc.actions.filter((a) => a.category === category.id).toSorted((a, b) => a.t - b.t || a.e - b.e);
    if (actions.length === 0) return [];
    return [{ category, actions, t: median(actions.map((a) => a.t)), e: mean(actions.map((a) => a.e)) }];
  });


/** How a cluster stands in the current view. */
export interface Standing {
  /** Another cluster is selected or focused. */
  receded: boolean;
  /** Rises from 0 to 1 as the strongest action's emphasis goes from 0.45 to 0.75. */
  play: number;
}

export const standing = (cluster: Cluster, selected: string | null, category: string | null, weight: (t: number) => number): Standing => {
  const holds = cluster.actions.some((a) => a.id === selected);
  return {
    receded: selected ? !holds : category !== null && category !== cluster.category.id,
    play: smoothstep((Math.max(...cluster.actions.map((a) => weight(a.t))) - 0.45) / 0.3),
  };
};
