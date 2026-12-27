# Changelog

## 0.1.1 — 2026-12-27

- **GPU display.** Every reported GPU is listed by name under the processor with its own
  utilisation, and the GPU card to the right of the CPU card plots one line per card with
  a matching colour dot. GPU reporting is enabled by the backend's GPU checkbox; usage
  comes from Komari's `gpu.detailed_info` / `gpu_devices` and Nezha's `state.gpu` /
  `state.gpus`.
- **Memory chart: Swap.** The Memory card in the Load tab draws Swap as its own right-axis
  series and shows `Swap used / total` beneath the chart.
- **Contributor templates.** Added GitHub issue forms (bug report, feature request,
  question) and a pull-request template.
- **README banner.** A 3000 × 1000 hero banner tops both READMEs at full width:
  Celadon wordmark, the theme tagline, and a collage of the real home, chart, latency and
  dark screenshots.
- **README banner height.** Raised the desktop collage screens about 25% (55–62% → 69–78%
  of source height) and re-spaced the collage.
- **Deep blue-grey dark palette.** The near-black dark canvas (`#111412`) is replaced by a
  deep blue-grey slate: `--paper #1c2430`, `--surface #243040`, `--wash #2c394a`, with
  matching text and border tokens. Contrast: ink on paper 13.9:1, muted on paper 7.4:1.
- **Chart switcher.** The Load / Latency / Online tabs now sit in the Charts heading row as a
  `Segmented` control, beside the time-range switch, instead of in a tab bar that squeezed
  the labels on narrow screens.
- **Latency chart.** Nezha's time-sorted ping points are pivoted into one row per timestamp
  before `<LineChart>` draws them, so every target gets a continuous line again instead of
  one-point fragments that render nothing.
- **Peak cut.** The Latency tab has a Peak cut (`消峰`) button that clamps each target's
  spikes at its own 95th percentile so the line stays readable.
- **Distinct latency colours.** Every latency target gets its own curve colour and a matching
  dot beside its name; colours no longer repeat after the first four.
- **Footer.** Removed the leftover `· zool-theme` text from the footer.
- **Monthly cost.** The metric now totals every paid node in one currency: English reads it
  in USD (`$`), Chinese converts and reads the total in CNY (`¥`) with the rate beside the
  node count. Rates come from a configurable Frankfurter endpoint (`costRateApiUrl`), are
  cached in the browser and refreshed at most once a day; built-in rates cover offline use.
- **Release artifacts.** Releases also attach `dist.zip`, the Nezha Frontend Management
  archive: the Nezha build under `dist/` with a non-empty `dist/index.html`, as Nezha
  v2.6+ requires. The Komari and Nezha install zips are unchanged.
- **README badges.** Added the release, downloads, stars, CI, last-commit and licence
  badges, the Komari / Nezha / daily-exchange-rate / i18n badges, and the language switch.

## 0.1.0 — 2026-12-27

First release of Celadon: the zool-theme layout and data model rebuilt on a mature
component library.

- **Ant Design 6 component layer.** Buttons, selects, segmented controls, tabs, tables,
  dialogs, descriptions, statistics and progress bars are Ant Design components; no
  hand-drawn UI remains. The light/dark palettes are wired through one `ConfigProvider`.
- **Recharts 3 charts.** Load, latency and online-history charts use a maintained chart
  library instead of bespoke SVG.
- **Same information architecture as zool-theme.** Fleet overview band, ledger and card
  views, filters/sort in the URL, node pages, system/network/billing details, 7-day
  reporting grid, and the Load / Latency / Online chart tabs.
- **Nezha online history** from `GET /api/v1/server/{id}/online-history`.
- Four languages (en, zh-CN, zh-TW, ja), light / dark / system appearance, settings from
  the Komari manifest or `celadon-dist/config.js`.
- `pnpm check` (types, 232 tests, i18n), `pnpm build` and `pnpm check:size` (600 KB gzip
  gate) pass.

## Credits

Based on [zool-theme](https://github.com/foru17/zool-theme) (MIT) by @luoleiorg.
