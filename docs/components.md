# Component layer

Celadon deliberately delegates the standard interface to a mature component library.

| UI | Library | Notes |
| --- | --- | --- |
| Buttons, selects, segmented controls, dropdowns, tabs | Ant Design 6 | `Button`, `Select`, `Segmented`, `Dropdown`, `Tabs` |
| Home ledger | Ant Design `Table` | one row per node, sortable columns |
| Node cards | Ant Design `Card` + `Skeleton` | the card view |
| Dialogs | Ant Design `Modal` | search (Cmd/Ctrl+K) and sign in |
| Node info | Ant Design `Descriptions` | System / Network / Billing |
| Overview numbers | Ant Design `Statistic` | overview band and online history |
| Usage bars | Ant Design `Progress` | CPU / memory / disk cells |
| Status tags | Ant Design `Tag` | region chips and filters |
| Charts | Recharts 3 | CPU, memory, disk, network, connections, load, latency |
| Icons | `@ant-design/icons` | no bespoke SVG icon set |

## Theme wiring

`src/app/theme.tsx` wraps the app in `ConfigProvider`:

- `algorithm` switches `theme.darkAlgorithm` / `theme.defaultAlgorithm` with the visitor's
  resolved appearance (`useScheme()`),
- `token` sets the Celadon palette (paper / ink / accent), Inter, radii and control height,
- `components` sets component-level tokens such as `Segmented.itemSelectedBg`.

Ant Design's CSS-in-JS is the only component CSS; `src/styles/app.css` contains Tailwind's
`@theme` tokens (`--paper`, `--ink`, `--line`, `--wash`, `--chart-1…4`) and layout classes
(`wrap`, `num`, `eyebrow`). No gradients, no decorative UI.

## Why the bundle is larger

Ant Design and Recharts add about 0.5 MB gzipped to the entry bundle (zool-theme was ~130 KB
because it hand-drew everything). `scripts/check-size.mjs` therefore has a 600 KB gzip gate
(`CELADON_SIZE_LIMIT`). The trade-off is deliberate: accessibility, keyboard support, table
behaviour and chart interaction come from maintained libraries.
