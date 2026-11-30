# After The Pause map

Interactive two-axis map of ways to hold a pause on AI development, for the *After The Pause* session. Across is time to implement; up is effectiveness.

All content is in `after-the-pause-data.json`: the phases, axis and legend labels, categories with their colours and positions, and actions.

## Run

```sh
nix run              # build the map and open it in the browser
nix run .#dev        # dev server, reloads when the data or source changes
nix build            # result/index.html, one self-contained file
nix flake check      # type check
```

`result/index.html` opens from disk and can be copied to any machine or host.

## Present

The map is a fixed 16:9 stage, 120 by 67.5 rem, centred on the screen. The root font size fits the stage to the screen, so every screen shows the same arrangement at a different size.

Each category is one cluster on a cloud outlined in the category's colour. Its actions step down from the earliest at the top left to the latest at the bottom right, joined by a rail of ring markers. `!` and `!!` mark cost; a lightbulb marks an action that needs research or engineering.

Each action belongs to the phase that starts at or before its timing. With a phase focused, its actions stay at full strength and the rest dim; the markers of its actions and of earlier phases' actions fill. Green means Australia could help, and nothing else is green.

| Action | How |
| --- | --- |
| Focus a phase | Click its name, or `←` `→` to step through the phases |
| Select an action | Click it; the other clusters recede |
| Focus a category | Click its name |
| Mark "Australia could help" | Right-click the action, or `A` with it selected; again to remove the mark |
| Move a cluster | Drag it. `R` returns every cluster to its position in the data |
| Scale the clusters | `2` smaller, `3` larger |
| Toggle the dark theme | `1` |
| Show the controls | `?` |
| Return to rest | `Esc`, or a click away from any control |

Marks, dragged positions and the scale are saved in the browser, so a refresh keeps them. Dragged positions belong to one `meta.version` of the data.

## Change the content

Edit `after-the-pause-data.json` under `nix run .#dev`.

- `from` on a phase is the timing at which it starts.
- `colour` on a category names its Catppuccin accent. Red is reserved for cost marks and green for "Australia could help".
- `at` on a category fixes the centre of its cluster, in rem on the stage. A category without it is placed by its scores: median `t` across, mean `e` up, moved the least distance that keeps clouds apart.
- `t` on an action orders it within its cluster and sets its phase. `cost` is 0, 1 or 2; `innovation` shows the lightbulb.

## Develop

```sh
nix develop          # bun and bun2nix; installs node_modules
bun run dev
bun run check        # svelte-check
bun add <package>    # updates bun.lock; postinstall regenerates bun.nix
```

| Path | Contents |
| --- | --- |
| `src/lib/model.ts` | Data schema and the validated document |
| `src/lib/clusters.ts` | One cluster per category, its scores, and its standing in the current view |
| `src/lib/placement.ts` | Scatter placement by score, and the scale at which the clusters fit |
| `src/lib/cloud.ts` | Cloud outline around a cluster |
| `src/lib/field.ts` | The background's colour ramp across the phases |
| `src/lib/phase.ts` | Phase membership and focus weights |
| `src/lib/workspace.svelte.ts` | View state, and the marks, positions and scale saved in the browser |
| `src/App.svelte` | The stage: measurement, placement, field, phase names, legend and axes key |
| `src/components/` | Cluster, clouds layer, phase bar, legend, axes key, help, lightbulb |
