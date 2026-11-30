<script lang="ts">
  // Phase names along the top, each centred over the columns of its phase. Clicking one focuses that phase.

  import type { Phase } from '../lib/model';
  import type { Focus } from '../lib/phase';
  import { workspace as ws } from '../lib/workspace.svelte';

  let { phases, centres, focus }: { phases: Phase[]; /** Centre of each phase's name, in rem. */ centres: number[]; focus: Focus } = $props();
</script>

<nav aria-label="Phases">
  {#each phases as phase, index (phase.name)}
    <button
      style:--x="{centres[index]}rem"
      style:opacity={0.42 + 0.58 * (focus.all + focus.phases[index]!)}
      aria-pressed={ws.phase === index}
      onclick={() => (ws.phase = ws.phase === index ? null : index)}
    >
      <strong>{phase.name}</strong>
      <span>{phase.hint}</span>
    </button>
  {/each}
</nav>

<style>
  nav {
    position: absolute;
    inset: 0 0 auto 0;
    height: var(--phase-bar);
  }

  button {
    position: absolute;
    top: 1.1rem;
    /* Centred on its x, and kept 1.5rem inside the stage's edges. */
    left: var(--x);
    translate: clamp(1.5rem - var(--x), -50%, var(--stage-width) - 1.5rem - var(--x) - 100%);
    padding: 0.2rem 1rem 0.35rem;
    border-radius: 0.1em;
    color: var(--ink);
    text-align: center;
    white-space: nowrap;
  }

  strong {
    display: block;
    font-size: 2.2rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.1;
  }

  span {
    display: block;
    font-size: 1.45rem;
    font-weight: 500;
    color: var(--ctp-text);
  }
</style>
