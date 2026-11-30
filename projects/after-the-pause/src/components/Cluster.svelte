<script lang="ts">
  // A cluster: a name and its actions, stepping down from earliest at the top left to latest at the
  // bottom right along a rail, on its cloud. The name means in play: it fades with the cluster's
  // strongest action, while each action dims by its own timing. The whole cluster recedes when
  // another is selected or focused.

  import type { Cluster, Standing } from '../lib/clusters';
  import { workspace as ws } from '../lib/workspace.svelte';
  import Bulb from './Bulb.svelte';

  let {
    cluster,
    position,
    standing,
    scale,
    rank,
    weight,
    fill,
  }: {
    cluster: Cluster;
    /** Top-left corner in rem; null while the cluster is measured. */
    position: { x: number; y: number } | null;
    standing: Standing;
    /** Font size in rem. */
    scale: number;
    /** Place in reading order, which sets its turn in the load sequence. */
    rank: number;
    /** Emphasis in [0, 1] of an action at timing `t`. */
    weight: (t: number) => number;
    /** Share in [0, 1] of the focus in which an action at timing `t` is in place; 0 with no phase focused. */
    fill: (t: number) => number;
  } = $props();

  const id = $derived(cluster.category.id);
  const { receded, play } = $derived(standing);

  function mark(event: MouseEvent, action: string) {
    event.preventDefault();
    ws.mark(action);
  }

  /** Pointer travel in px before a press becomes a drag. */
  const SLOP = 4;
  /** The press in progress: its last pointer position, and whether it has become a drag. */
  let press: { x: number; y: number; dragging: boolean } | null = null;
  /** The press just released was a drag, so its click is swallowed. */
  let dragged = false;

  function onpointerdown(event: PointerEvent) {
    dragged = false;
    if (event.button === 0) press = { x: event.clientX, y: event.clientY, dragging: false };
  }

  function onpointermove(event: PointerEvent) {
    if (!press) return;
    const [dx, dy] = [event.clientX - press.x, event.clientY - press.y];
    if (!press.dragging && Math.hypot(dx, dy) < SLOP) return;
    if (!press.dragging) (event.currentTarget as Element).setPointerCapture(event.pointerId);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    ws.move(id, dx / rem, dy / rem);
    press = { x: event.clientX, y: event.clientY, dragging: true };
  }

  function onpointerup() {
    dragged = press?.dragging ?? false;
    press = null;
  }

  function onclickcapture(event: MouseEvent) {
    if (dragged) event.stopPropagation();
    dragged = false;
  }

</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<section
  data-cluster={id}
  class:placed={position !== null}
  class:receded
  style:left={position && `${position.x}rem`}
  style:top={position && `${position.y}rem`}
  style:font-size={position ? `${scale}rem` : null}
  style:--play={play}
  style:--accent="var(--ctp-{cluster.category.colour})"
  style:--rank={rank}
  {onpointerdown}
  {onpointermove}
  {onpointerup}
  onpointercancel={onpointerup}
  {onclickcapture}
>
  <h2 class="heading">
    <button class="category" aria-pressed={ws.category === id} onclick={() => ws.focus(id)}>{cluster.category.name}</button>
  </h2>
  <ul>
    {#each cluster.actions as action, step (action.id)}
      <li style:--step={step}>
        <button
          class="action"
          data-action={action.id}
          data-marked={ws.marks.has(action.id) || undefined}
          aria-pressed={ws.selected === action.id}
          style:--weight={weight(action.t)}
          style:--fill={fill(action.t)}
          onclick={() => ws.select(action.id)}
          oncontextmenu={(event) => mark(event, action.id)}
        >
          <span class="marker"></span>
          <span class="text"
            ><span class="name">{#each action.name.split(' ') as word, n (n)}{#if n > 0}{' '}{/if}<span class="word">{word}</span>{/each}</span
            >{#if action.cost}<span class="cost" aria-label={action.cost === 1 ? 'costly' : 'very costly'}>{'!'.repeat(action.cost)}</span
              >{/if}{#if action.innovation}<Bulb />{/if}</span
          >
        </button>
      </li>
    {/each}
  </ul>
</section>

<style>
  section {
    /* Share of the cluster not receded (selection, category focus). */
    --rest: calc(1 - var(--recede));
    /* Strength of a receded cluster's text, markers and rail. */
    --floor: 0.42;
    --strength: calc((var(--floor) + (1 - var(--floor)) * var(--rest)) * 100%);
    --recede: 0;
    /* Distance from a row's left edge to its timing marker's left edge, and to the marker's centre. */
    --inset: 0.25em;
    /* Radius of a timing marker. */
    --node: 0.31em;
    --rail-x: calc(var(--inset) + var(--node));
    /* Indent of each action beyond the one before it. */
    --stair: 0.75em;
    position: absolute;
    top: 0;
    left: 0;
    /* Measured at a fixed size so every screen measures alike. */
    font-size: 16px;
    padding: 1em;
    color: color-mix(in oklab, var(--ink) var(--strength), transparent);
    visibility: hidden;
    transition: --recede 0.35s ease;
    /* The cluster is dragged to move it. */
    cursor: grab;
    user-select: none;
    touch-action: none;
  }

  .placed {
    visibility: visible;
    animation: arrive 0.5s cubic-bezier(0.2, 0.7, 0.2, 1) calc(var(--rank) * 45ms) both;
  }

  @keyframes arrive {
    from {
      opacity: 0;
    }
  }

  .receded {
    --recede: 1;
  }

  /* The name fades with the cloud under phase focus; actions take only their own timing's emphasis. */
  .heading {
    opacity: calc(0.35 + 0.65 * var(--play));
    margin: 0 0 0.15em;
    font: inherit;
  }

  .category {
    display: inline-block;
    /* Text starts at the markers' left edge, less a capital's side bearing. */
    padding: 0 0.3em 0 calc(var(--inset) / 1.24 - 0.05em);
    font-size: 1.24em;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.005em;
    white-space: nowrap;
    border-radius: 0.1em;
  }

  .category[aria-pressed='true'] {
    text-decoration: underline;
    text-decoration-thickness: 0.08em;
    text-underline-offset: 0.18em;
  }

  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* Each action steps right of the one before; a row is as wide as its content. */
  li {
    position: relative;
    width: fit-content;
    margin-left: calc(var(--step) * var(--stair));
  }

  /* The rail: from the edge of each timing marker down to the next row, then across to the edge of its marker. */
  li:not(:last-child)::after {
    content: '';
    position: absolute;
    left: calc(var(--rail-x) - 0.045em);
    top: calc(0.8em + var(--node));
    width: calc(var(--stair) - var(--node) + 0.045em);
    height: calc(100% - var(--node));
    border: solid color-mix(in oklab, var(--accent) var(--strength), transparent);
    border-width: 0 0 0.09em 0.09em;
    border-bottom-left-radius: 0.3em;
    opacity: 0.7;
  }

  .action {
    position: relative;
    z-index: 1;
    display: flex;
    gap: 0.5em;
    width: 100%;
    padding: 0.18em 0.6em 0.18em var(--inset);
    border-radius: 0.1em;
    font-weight: var(--action-weight);
    line-height: 1.25;
    text-align: left;
    transition:
      background-color 0.2s ease,
      color 0.2s ease;
  }

  /* The name, wrapped at spaces beyond about 32 characters, then its marks after its last line. */
  .text {
    display: inline-block;
    max-inline-size: 32ch;
    opacity: calc(0.32 + 0.68 * var(--weight));
    text-wrap: balance;
  }

  .word {
    white-space: nowrap;
  }

  /* A ring on the rail in the cluster's accent, filled while the action is in place under the focused phase. */
  .marker {
    flex: none;
    align-self: start;
    width: 0.62em;
    height: 0.62em;
    /* Centred on the first line. */
    margin-top: calc((1.25em - 0.62em) / 2);
    border-radius: 50%;
    background: color-mix(in oklab, var(--accent) calc(var(--fill, 0) * 100%), var(--surface));
    box-shadow: inset 0 0 0 calc(0.17em - 0.05em * var(--fill, 0)) color-mix(in oklab, var(--accent) var(--strength), transparent);
    opacity: calc(0.32 + 0.68 * max(var(--weight), var(--fill, 0)));
  }

  .cost,
  .action :global(svg) {
    margin-left: 0.3em;
  }

  .action :global(svg) {
    vertical-align: -0.1em;
    opacity: calc(var(--floor) + (1 - var(--floor)) * var(--rest));
  }

  .action:is([data-marked], [aria-pressed='true']) :global(svg) {
    opacity: 1;
  }

  .cost {
    font-size: 1.1em;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: var(--ctp-red);
    opacity: calc(0.45 + 0.55 * var(--rest));
  }

  /* A mark keeps full strength in every state. Selection fills the row with text colour; selected and marked keeps the green and adds a ring. */
  .action:is([data-marked], [aria-pressed='true']) {
    color: var(--ctp-base);
    opacity: 1;
  }

  .action:is([data-marked], [aria-pressed='true']) .text {
    opacity: 1;
  }

  .action[data-marked] {
    background: var(--ctp-green);
  }

  .action[aria-pressed='true']:not([data-marked]) {
    background: var(--ink);
  }

  .action[data-marked][aria-pressed='true'] {
    box-shadow: 0 0 0 0.14em var(--ink);
  }

  .action:is([data-marked], [aria-pressed='true']) .cost {
    color: var(--ctp-base);
    opacity: 1;
  }

  .action:is([data-marked], [aria-pressed='true']) .marker {
    background: transparent;
    box-shadow: inset 0 0 0 0.17em var(--ctp-base);
    opacity: 1;
  }

  .action:hover:not([data-marked], [aria-pressed='true']) {
    background: color-mix(in oklab, var(--ink) 7%, transparent);
  }
</style>
