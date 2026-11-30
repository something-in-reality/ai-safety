<script lang="ts">
  import { onMount } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion, Tween } from 'svelte/motion';
  import Cluster from './components/Cluster.svelte';
  import Clouds, { type Cloud } from './components/Clouds.svelte';
  import Axes from './components/Axes.svelte';
  import Legend from './components/Legend.svelte';
  import Help from './components/Help.svelte';
  import PhaseBar from './components/PhaseBar.svelte';
  import { clusters, standing } from './lib/clusters';
  import { blob, extent } from './lib/cloud';
  import { colourAt } from './lib/field';
  import { doc } from './lib/model';
  import { focusOn, focusReached, focusWeight, phaseAt } from './lib/phase';
  import { place, timingScale, type Box, type Size } from './lib/placement';
  import { workspace as ws } from './lib/workspace.svelte';

  const { phases, min, max } = doc.meta.axes.x;
  const groups = clusters(doc);

  /** The stage in rem. app.css sizes the root font so that it fits the screen. */
  const STAGE = { width: 120, height: 67.5, phases: 6, axis: 3.75, margin: { x: 1.5, y: 1.5 } };
  const bounds: Box = { x0: STAGE.axis, y0: STAGE.phases, x1: STAGE.width - STAGE.margin.x, y1: STAGE.height - STAGE.margin.y };

  let stage: HTMLElement;
  /** Padding of a cloud around its cluster's text, in em of the action text. */
  const CLOUD_PAD = 0.5;

  /** Each cluster's cloud box in em from the cluster's corner, measured once the fonts have settled. */
  let measured = $state<Map<string, Box> | null>(null);
  const size = (box: Box): Size => ({ width: box.x1 - box.x0, height: box.y1 - box.y0 });

  onMount(async () => {
    await document.fonts.ready;
    measured = new Map(
      [...stage.querySelectorAll<HTMLElement>('[data-cluster]')].map((element) => {
        const em = parseFloat(getComputedStyle(element).fontSize);
        const origin = element.getBoundingClientRect();
        const corners = [...element.querySelectorAll('.category, .action')].flatMap((part): [number, number][] => {
          const { left, top, right, bottom } = part.getBoundingClientRect();
          const [x0, y0, x1, y1] = [left - origin.left, top - origin.top, right - origin.left, bottom - origin.top].map((v) => v / em) as [number, number, number, number];
          return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
        });
        return [element.dataset.cluster!, extent(corners, CLOUD_PAD)];
      }),
    );
  });

  /** Each cluster's phase: the one weighing most at its median timing. */
  const phaseOf = groups.map((cluster) => phaseAt(phases, cluster.t));

  const placement = $derived(
    measured &&
      place(
        groups.map((cluster, i) => ({ size: size(measured!.get(cluster.category.id)!), t: cluster.t, e: cluster.e, phase: phaseOf[i]! })),
        // The gap is in em of the action text, between clouds' boxes; order holds for a timing step of 0.5 and an effectiveness step of 0.3.
        { bounds, timings: [min, max], gap: 0.5, fill: 0.72, even: 0.3, keep: { t: 0.5, e: 0.3 } },
      ),
  );

  /** Size of the clusters' text in rem: the placed scale times the zoom. */
  const scale = $derived((placement?.scale ?? 1) * ws.zoom);

  /** Each cluster's standing in the current view. */
  const standings = $derived(groups.map((cluster) => standing(cluster, ws.selected, ws.category, weight)));

  /**
   * Each cloud's box in rem: centred where its category is fixed in the data, else where it is
   * placed, then moved by where its cluster was dragged.
   */
  const boxes = $derived(
    placement &&
      groups.map((cluster, i): Box => {
        const { width, height } = size(measured!.get(cluster.category.id)!);
        const placed = { x: placement.positions[i]!.x + (width * placement.scale) / 2, y: placement.positions[i]!.y + (height * placement.scale) / 2 };
        const centre = cluster.category.at ?? placed;
        const dragged = ws.offset(cluster.category.id);
        const [x, y, w, h] = [centre.x + dragged.x, centre.y + dragged.y, (width * scale) / 2, (height * scale) / 2];
        return { x0: x - w, y0: y - h, x1: x + w, y1: y + h };
      }),
  );

  /** Each cluster's centre x in rem once placed. */
  const centres = $derived(boxes?.map((box) => (box.x0 + box.x1) / 2));

  /** Each cluster's corner in rem: its cloud box's corner less the box's offset from the cluster. */
  const corners = $derived(
    boxes?.map((box, i) => {
      const own = measured!.get(groups[i]!.category.id)!;
      return { x: box.x0 - own.x0 * scale, y: box.y0 - own.y0 * scale };
    }),
  );

  /** One cloud per cluster, in stage rem, once placed. */
  const clouds = $derived<Cloud[]>(boxes?.map((box, i) => ({ id: groups[i]!.category.id, d: blob(box), colour: groups[i]!.category.colour, ...standings[i]! })) ?? []);

  /** Clusters in reading order, which is also tab order: left to right by their centres once placed, else by timing. */
  const ordered = $derived(
    groups
      .map((cluster, i) => ({ cluster, position: corners?.[i] ?? null, standing: standings[i]!, order: centres?.[i] ?? cluster.t }))
      .toSorted((a, b) => a.order - b.order),
  );

  /**
   * Centre of each phase's name in rem: the mean x of its clusters, or its start on the timing axis
   * if it has none. The field's colour stops sit at the same points.
   */
  const headings = $derived.by(() => {
    const x = timingScale(placement?.axis ?? [{ t: min, x: bounds.x0 }, { t: max, x: bounds.x1 }]);
    return phases.map((phase, k) => {
      const own = (centres ?? []).filter((_, i) => phaseOf[i] === k);
      return own.length > 0 ? own.reduce((sum, c) => sum + c, 0) / own.length : x(phase.from);
    });
  });
  /** A left-to-right gradient with a stop from `stop(k)` at each phase's heading; the stage is centred. */
  const gradient = (stop: (k: number) => string) =>
    `linear-gradient(to right, ${headings.map((h, k) => `${stop(k)} calc(50% + ${(h - STAGE.width / 2).toFixed(2)}rem)`).join(', ')})`;

  // Phase focus, cross-fading when the focused phase changes.
  const focus = Tween.of(() => focusOn(phases, ws.phase), {
    duration: () => (prefersReducedMotion.current ? 0 : 400),
    easing: cubicOut,
  });
  const weight = (t: number) => focusWeight(phases, focus.current, t);
  /** Share of the focus in which an action at timing `t` is in place: its own phase and those after it. */
  const fill = (t: number) => focusReached(phases, focus.current, t);

  const field = $derived(gradient((k) => colourAt(k / Math.max(1, phases.length - 1))));
  /** Washes the field towards the base colour at each phase outside the focus. */
  const veil = $derived(gradient((k) => `color-mix(in oklab, var(--ctp-base) ${((1 - focus.current.all - focus.current.phases[k]!) * 70).toFixed(1)}%, transparent)`));

  function onkeydown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowRight':
        ws.step(1, phases.length);
        break;
      case 'ArrowLeft':
        ws.step(-1, phases.length);
        break;
      case 'Escape':
        ws.reset();
        ws.help = false;
        break;
      case 'a':
      case 'A':
        if (ws.selected && !event.repeat) ws.mark(ws.selected);
        break;
      case 'r':
      case 'R':
        ws.resetOffsets();
        break;
      case '2':
        ws.scale(1 / 1.05);
        break;
      case '3':
        ws.scale(1.05);
        break;
      case '?':
        if (!event.repeat) ws.help = !ws.help;
        break;
      case '1':
        if (!event.repeat) ws.dark = !ws.dark;
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  // A click on anything but a control clears the selection and category focus.
  function onclick(event: MouseEvent) {
    if (!(event.target as Element).closest('button')) ws.clear();
  }
</script>

<svelte:window {onkeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<main data-theme={ws.dark ? 'dark' : 'light'} style:background-image="{veil}, {field}" {onclick}>
  <div class="stage" bind:this={stage} style:--stage-width="{STAGE.width}rem" style:--stage-height="{STAGE.height}rem" style:--phase-bar="{STAGE.phases}rem">
    <Clouds {clouds} width={STAGE.width} height={STAGE.height} />
    <PhaseBar {phases} centres={headings} focus={focus.current} />
    <div class="axes"><Axes /></div>
    {#each ordered as { cluster, position, standing }, rank (cluster.category.id)}
      <Cluster {cluster} {position} {standing} {rank} {scale} {weight} {fill} />
    {/each}
    <footer style:left="{STAGE.axis}rem" style:right="{STAGE.margin.x}rem" style:bottom="0.6rem">
      <Legend />
    </footer>
    {#if ws.help}<Help />{/if}
  </div>
</main>

<style>
  main {
    position: fixed;
    inset: 0;
    overflow: hidden;
    background-color: var(--ctp-base);
    color: var(--ink);
  }

  .stage {
    position: absolute;
    /* Centred without a transform, so the clouds blend with the background. */
    left: calc(50% - var(--stage-width) / 2);
    top: calc(50% - var(--stage-height) / 2);
    width: var(--stage-width);
    height: var(--stage-height);
  }

  .axes {
    position: absolute;
    left: 1.2rem;
    bottom: 0.6rem;
  }

  /* The legend at the bottom right. */
  footer {
    position: absolute;
    display: flex;
    flex-direction: row-reverse;
    gap: 2.5rem;
    align-items: flex-end;
  }
</style>
