// The field: colour across the stage, cooling from the scramble to the durable pause.

/** The field at shares of its run from the first phase to the last, interpolated in oklab. */
const STOPS: { at: number; colour: string }[] = [
  { at: 0, colour: 'color-mix(in oklab, var(--ctp-peach) 16%, var(--ctp-base))' },
  { at: 0.5, colour: 'var(--ctp-base)' },
  { at: 1, colour: 'color-mix(in oklab, var(--ctp-blue) 14%, var(--ctp-base))' },
];

/** CSS colour of the field at share `at` of its run, in [0, 1]. */
export function colourAt(at: number): string {
  const next = STOPS.findIndex((stop) => stop.at >= at);
  if (next <= 0) return STOPS.at(next === 0 ? 0 : -1)!.colour;
  const [a, b] = [STOPS[next - 1]!, STOPS[next]!];
  return `color-mix(in oklab, ${a.colour} ${((1 - (at - a.at) / (b.at - a.at)) * 100).toFixed(1)}%, ${b.colour})`;
}
