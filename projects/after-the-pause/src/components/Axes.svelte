<script lang="ts">
  // Axis key: an arrow up and an arrow across from one origin, each with its axis label.

  import { doc } from '../lib/model';

  const { x, y } = doc.meta.axes;
</script>

<div>
  <svg viewBox="0 0 13.5 8.5" aria-hidden="true">
    <defs>
      <marker id="axis-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M1 1 9 5 1 9" />
      </marker>
    </defs>
    <path d="M0.5 0.4V8H13.1" marker-start="url(#axis-arrow)" marker-end="url(#axis-arrow)" />
  </svg>
  <span class="y">{y.label}</span>
  <span class="x">{x.label}</span>
</div>

<style>
  div {
    position: relative;
    width: 13.5rem;
    height: 8.5rem;
    font-size: 1rem;
    font-weight: 600;
    color: var(--ctp-text);
    pointer-events: none;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  path {
    fill: none;
    stroke: currentColor;
    stroke-width: 0.12;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  marker path {
    stroke-width: 1.6;
  }

  span {
    position: absolute;
    white-space: nowrap;
    line-height: 1;
  }

  /* Reads upward beside the vertical arrow. */
  .y {
    left: 1.05rem;
    bottom: 1.1rem;
    writing-mode: vertical-rl;
    rotate: 180deg;
  }

  .x {
    left: 2.9rem;
    bottom: 0.95rem;
  }
</style>
