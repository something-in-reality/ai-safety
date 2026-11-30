// Schema for after-the-pause-data.json, covering the fields the map reads, and the validated document.

import * as v from 'valibot';
import source from '../../after-the-pause-data.json';

const Phase = v.object({
  name: v.string(),
  hint: v.string(),
  /** Timing at which the phase starts. */
  from: v.number(),
});

const Meta = v.object({
  version: v.string(),
  axes: v.object({
    x: v.object({ label: v.string(), min: v.number(), max: v.number(), phases: v.array(Phase) }),
    y: v.object({ label: v.string() }),
  }),
  legend: v.object({ innovation: v.string(), cost: v.string(), note: v.string() }),
});

const Category = v.object({
  id: v.string(),
  name: v.string(),
  /** Catppuccin Latte accent of the category's cloud and nodes. */
  colour: v.picklist(['rosewater', 'flamingo', 'pink', 'mauve', 'maroon', 'peach', 'yellow', 'teal', 'sky', 'sapphire', 'blue', 'lavender']),
  /** Centre of the category's cluster on the stage in rem; a category without it is placed by its scores. */
  at: v.optional(v.object({ x: v.number(), y: v.number() })),
});

const Action = v.object({
  id: v.string(),
  name: v.string(),
  category: v.string(),
  t: v.number(),
  e: v.number(),
  cost: v.picklist([0, 1, 2]),
  innovation: v.boolean(),
});

const Doc = v.pipe(
  v.object({
    meta: Meta,
    categories: v.array(Category),
    actions: v.array(Action),
  }),
  v.check((doc) => {
    const categories = new Set(doc.categories.map((c) => c.id));
    return doc.actions.every((a) => categories.has(a.category));
  }, 'Every action must name an existing category.'),
  v.check(({ meta, actions }) => actions.every((a) => a.t >= meta.axes.x.min && a.t <= meta.axes.x.max), 'Every timing must lie in the timing axis range.'),
);

export type Doc = v.InferOutput<typeof Doc>;
export type Phase = v.InferOutput<typeof Phase>;
export type Category = v.InferOutput<typeof Category>;
export type Action = v.InferOutput<typeof Action>;

/** The map's content, validated. Throws `v.ValiError` with a readable message on invalid data. */
export const doc: Doc = v.parse(Doc, source);
