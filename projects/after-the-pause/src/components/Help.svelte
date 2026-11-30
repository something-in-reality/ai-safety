<script lang="ts">
  // Help: the map's controls, shown over the stage.

  const controls: [string, string][] = [
    ['Click a phase, or ← →', 'Focus a phase'],
    ['Click an action', 'Select it'],
    ['Click a category name', 'Focus the category'],
    ['Right-click, or A', 'Mark "Australia could help"'],
    ['Drag a cluster', 'Move it'],
    ['R', 'Return clusters to their places'],
    ['2 / 3', 'Smaller / larger'],
    ['1', 'Dark theme'],
    ['Esc', 'Clear selection and focus'],
    ['?', 'Show or hide this help'],
  ];
</script>

<aside>
  <h2>Controls</h2>
  <dl>
    {#each controls as [input, effect] (input)}
      <dt>{input}</dt>
      <dd>{effect}</dd>
    {/each}
  </dl>
</aside>

<style>
  aside {
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
    z-index: 2;
    padding: 2rem 2.6rem 2.2rem;
    font-size: 1.35rem;
    color: var(--ink);
    background: var(--surface);
    border: 0.08rem solid var(--ctp-overlay1);
    border-radius: 1.6rem;
    box-shadow: 0 1rem 3rem color-mix(in oklab, var(--ctp-crust) 70%, transparent);
  }

  h2 {
    margin: 0 0 1rem;
    font-size: 1.8rem;
    font-weight: 700;
  }

  dl {
    display: grid;
    grid-template-columns: auto auto;
    gap: 0.5rem 2.4rem;
    margin: 0;
    white-space: nowrap;
  }

  dt {
    font-weight: 650;
  }

  dd {
    margin: 0;
    color: var(--ctp-text);
  }
</style>
