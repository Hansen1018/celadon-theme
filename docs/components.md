# Component layer

Celadon ships its own shadcn/ui-style component kit in `src/components/ui/`. The
primitives are local Tailwind CSS v4 components; interactive surfaces that need focus
management, keyboard navigation and collision-aware positioning are built on Radix UI.

| UI | Implementation | Notes |
| --- | --- | --- |
| Buttons, inputs, cards, badges, alerts | Local primitives (`src/components/ui/`) | Tailwind v4 utilities, CVA variants, `clsx` + `tailwind-merge` |
| Dialogs | Radix Dialog | search (Cmd/Ctrl+K) and sign in |
| Dropdowns, popovers, tooltips | Radix Dropdown Menu / Popover / Tooltip | sort menu, preferences, group/region filters, node switcher |
| Selects and multi-selects | Local listbox on Radix Popover | searchable, keyboard navigable (`role="combobox"`, `role="listbox"`) |
| Segmented controls | Local `Segmented` radio group | WAI-ARIA radio group with arrow / Home / End keys |
| Tabs | Radix Tabs | Load / Latency / Online chart tabs |
| Checkbox and switch | Radix Checkbox / Switch | latency series toggles, settings switches |
| Home ledger | Local `Table` + `LedgerTable` | semantic `<table>`, one row per node, sortable headers with `aria-sort` |
| Node cards | Local `Card` + `Skeleton` | the card view |
| Node info | Local `Descriptions` | System / Network / Billing definition lists |
| Overview numbers | Local `Statistic` | overview band and online history |
| Usage bars | Local `Progress` | CPU / memory / disk cells, supports discrete steps |
| Status tags | Local `Badge` + `RegionTag` | region chips and filters |
| Toasts | `sonner` | mounted once from `ThemeProvider` |
| Charts | Recharts 3 | CPU, memory, disk, network, connections, load, GPU, latency, online history |
| Icons | `lucide-react` | brand glyphs that lucide does not ship (GitHub) are inline SVG |

## Theme wiring

`src/app/theme.tsx` is a small provider that wraps the app in Radix `TooltipProvider` and
mounts the `sonner` `<Toaster>`. Everything else is styled with the design tokens in
`src/styles/app.css`:

- CSS variables define the Celadon palette (`--paper`, `--ink`, `--muted`, `--line`,
  `--wash`, `--sage`, `--sage-text`, plus `--surface`, `--good`, `--warn`, `--warn-fill`,
  `--danger` and chart colours), radii, shadows and motion easing,
- `@theme inline` maps them to Tailwind utilities such as `bg-paper`, `text-muted`,
  `border-line`, `shadow-card` and `font-sans`,
- `[data-theme=dark]` swaps the light paper palette for the deep ink-jade dark palette,
- Radix open/close states use short scale/opacity keyframes, with a global
  `prefers-reduced-motion` fallback.

There is no CSS-in-JS runtime. Tailwind v4 compiles the component classes and tokens into
one stylesheet (~11 kB gzipped).

## Bundle size

The entry script is about 320 kB gzipped per target (Komari and Nezha), down from about
525 kB with Ant Design. Recharts and React account for most of it; the local UI kit adds
only a few Radix packages and a small amount of Tailwind-generated CSS. `scripts/check-size.mjs`
keeps a 600 KB gzip gate (`CELADON_SIZE_LIMIT`) to catch accidental growth while leaving
headroom for future features.
