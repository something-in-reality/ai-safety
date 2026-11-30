// View state: selection, focus, theme, help, the actions marked "Australia could help", and how clusters were dragged and scaled.

import { PersistedState } from 'runed';
import { doc } from './model';

class Workspace {
  readonly #ids: ReadonlySet<string>;
  readonly #marks = new PersistedState<string[]>('after-the-pause:marks', []);
  readonly #zoom = new PersistedState<number>('after-the-pause:zoom', 1);
  readonly #offsets = new PersistedState<Record<string, { x: number; y: number }>>(`after-the-pause:offsets:${doc.meta.version}`, {});

  /** Selected action id. */
  selected = $state<string | null>(null);
  /** Focused phase index; null shows all phases. */
  phase = $state<number | null>(null);
  /** Focused category id. */
  category = $state<string | null>(null);
  /** Dark theme. */
  dark = $state(false);
  /** The help panel is shown. */
  help = $state(false);
  /** Ids of the marked actions that are in the document, persisted in localStorage. */
  readonly marks: ReadonlySet<string> = $derived(new Set(this.#marks.current.filter((id) => this.#ids.has(id))));

  constructor(ids: Iterable<string>) {
    this.#ids = new Set(ids);
  }

  /** Steps the phase focus through each of `count` phases in order, then none. */
  step(delta: 1 | -1, count: number): void {
    const next = ((this.phase ?? count) + delta + count + 1) % (count + 1);
    this.phase = next === count ? null : next;
  }

  /** Toggles the selection of action `id`, clearing category focus. */
  select(id: string): void {
    this.selected = this.selected === id ? null : id;
    this.category = null;
  }

  /** Toggles focus on category `id`, clearing the selection. */
  focus(category: string): void {
    this.selected = null;
    this.category = this.category === category ? null : category;
  }

  /** Clears the selection and category focus. */
  clear(): void {
    this.selected = null;
    this.category = null;
  }

  /** Returns the map to rest: no selection, category focus or phase focus. */
  reset(): void {
    this.clear();
    this.phase = null;
  }

  mark(id: string): void {
    this.#marks.current = this.marks.has(id) ? [...this.marks].filter((x) => x !== id) : [...this.marks, id];
  }

  /** Displacement in rem of cluster `id` from its position in this version of the document, persisted in localStorage. */
  offset(id: string): { x: number; y: number } {
    return this.#offsets.current[id] ?? { x: 0, y: 0 };
  }

  /** Moves cluster `id` by (`dx`, `dy`) rem. */
  move(id: string, dx: number, dy: number): void {
    const { x, y } = this.offset(id);
    this.#offsets.current = { ...this.#offsets.current, [id]: { x: x + dx, y: y + dy } };
  }

  /** Scale of every cluster about its centre, persisted in localStorage. */
  get zoom(): number {
    return this.#zoom.current;
  }

  /** Scales every cluster by `factor`, within half to twice its placed size. */
  scale(factor: number): void {
    this.#zoom.current = Math.min(2, Math.max(0.5, this.#zoom.current * factor));
  }

  /** Returns every cluster to its position in the document. */
  resetOffsets(): void {
    this.#offsets.current = {};
  }
}

export const workspace = new Workspace(doc.actions.map((a) => a.id));
