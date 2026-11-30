<script lang="ts" module>
  import type { Category } from '../lib/model';

  export interface Cloud {
    id: string;
    /** SVG path in rem. */
    d: string;
    colour: Category['colour'];
    receded: boolean;
    play: number;
  }
</script>

<script lang="ts">
  // The clouds of every cluster in one layer behind the clusters: a neutral fill outlined in the cluster's accent.

  let { clouds, width, height }: { clouds: Cloud[]; width: number; height: number } = $props();
</script>

<svg aria-hidden="true" viewBox="0 0 {width} {height}">
  {#each clouds as cloud (cloud.id)}
    <g class:receded={cloud.receded} style:--accent="var(--ctp-{cloud.colour})" style:--play={cloud.play}>
      <path d={cloud.d} />
    </g>
  {/each}
</svg>

<style>
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    animation: arrive 0.5s ease both;
  }

  @keyframes arrive {
    from {
      opacity: 0;
    }
  }

  g {
    --recede: 0;
    /* A receded cloud keeps 28% of its strength. */
    opacity: calc((0.03 + 0.97 * var(--play)) * (0.28 + 0.72 * (1 - var(--recede))));
    transition: --recede 0.35s ease;
  }

  g.receded {
    --recede: 1;
  }

  path {
    fill: color-mix(in oklab, var(--surface) 60%, transparent);
    stroke: var(--accent);
    stroke-width: 0.14;
  }
</style>
