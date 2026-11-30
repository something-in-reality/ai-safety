<script lang="ts">
  // Legend: the two marks an action can carry, and a timing marker beside what the order of a cluster's actions means.

  import { doc } from '../lib/model';
  import Bulb from './Bulb.svelte';

  const { innovation, cost, note } = doc.meta.legend;
</script>

<ul>
  <li><Bulb />{innovation}</li>
  <li><span class="cost">!</span>{cost}</li>
  <li class="tiers"><span class="node"></span><span class="note">{note}</span></li>
</ul>

<style>
  ul {
    display: grid;
    gap: 0.2rem;
    margin: 0;
    padding: 0.5rem 0.9rem;
    list-style: none;
    font-size: 1rem;
    font-weight: 500;
    color: var(--ctp-text);
    border: 0.08rem solid var(--ctp-overlay1);
    border-radius: 0.9rem;
    background: color-mix(in oklab, var(--surface) 60%, transparent);
    pointer-events: none;
  }

  /* Marks share one column, so every label starts at the same edge. */
  li {
    display: grid;
    grid-template-columns: 1em auto;
    column-gap: 0.5em;
    align-items: center;
    white-space: nowrap;
  }

  li > :first-child {
    justify-self: center;
  }

  .cost {
    font-weight: 800;
    color: var(--ctp-red);
  }

  /* The note wraps onto two lines, with the marker on its first line. */
  .tiers {
    align-items: start;
  }

  .note {
    max-inline-size: 13em;
    white-space: normal;
    text-wrap: balance;
    line-height: 1.2;
  }

  /* A timing marker as drawn on a cluster's rail. */
  .node {
    width: 0.62em;
    height: 0.62em;
    margin-top: calc((1.2em - 0.62em) / 2);
    border-radius: 50%;
    box-shadow: inset 0 0 0 0.17em var(--ctp-subtext0);
  }
</style>
