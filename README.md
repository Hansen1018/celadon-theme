<p align="center">
  <img src="docs/brand/banner.png" alt="Celadon — a calm status page theme for Komari and Nezha" width="100%" />
</p>

# Celadon

**A calm status page for [Komari](https://github.com/komari-monitor/komari) and
[Nezha](https://github.com/nezhahq/nezha), built with local shadcn/ui-style components on
Radix UI and Tailwind CSS v4.**

Celadon keeps the layout and information structure of
[zool-theme](https://github.com/foru17/zool-theme): a fleet overview band, a ledger of nodes,
node pages with live and historical charts. The difference is the UI layer: a local
shadcn/ui-style component kit on Radix primitives and Tailwind CSS v4, with accessible
keyboard, focus and layering behaviour instead of a heavy runtime component library.

<p align="center">
  <a href="https://github.com/Hansen1018/celadon-theme/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Hansen1018/celadon-theme?style=flat-square&color=191B1A&label=release" /></a>
  <a href="https://github.com/Hansen1018/celadon-theme/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/Hansen1018/celadon-theme/total?style=flat-square&color=191B1A" /></a>
  <a href="https://github.com/Hansen1018/celadon-theme/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/Hansen1018/celadon-theme?style=flat-square&color=191B1A" /></a>
  <a href="https://github.com/Hansen1018/celadon-theme/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Hansen1018/celadon-theme/actions/workflows/ci.yml/badge.svg" /></a>
  <a href="https://github.com/Hansen1018/celadon-theme/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/Hansen1018/celadon-theme?style=flat-square&color=53695A" /></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-53695A?style=flat-square" /></a>
  <br />
  <img alt="Komari 1.4+" src="https://img.shields.io/badge/Komari-1.4%2B-B8C8BE?style=flat-square" />
  <img alt="Nezha v2" src="https://img.shields.io/badge/Nezha-v2-B8C8BE?style=flat-square" />
  <img alt="Daily exchange rates" src="https://img.shields.io/badge/exchange%20rates-daily-B8C8BE?style=flat-square" />
  <img alt="Languages" src="https://img.shields.io/badge/i18n-en%20·%20zh--CN%20·%20zh--TW%20·%20ja-B8C8BE?style=flat-square" />
</p>

<p align="center">
  English · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <img src="docs/screenshots/home-light.png" alt="Celadon home page, light" width="880" />
</p>

## Stack

- **Local shadcn/ui-style components** — `src/components/ui/`: Button, Select, MultiSelect,
  Segmented, Tabs, Table, Dialog, Dropdown, Popover, Tooltip, Checkbox, Switch, Descriptions,
  Statistic, Progress, Badge, Skeleton and Empty, styled with Tailwind CSS v4
- **Radix UI** — accessible Dialog, Popover, Dropdown Menu, Tabs, Checkbox, Switch and Tooltip
  primitives underneath the local components
- **Recharts 3** — all line and area charts
- React 19, TypeScript, Vite 8, Tailwind CSS v4, lucide-react icons, sonner toasts
- i18next — English, 简体中文, 繁體中文, 日本語

The theme is a single React app with a thin adapter per backend: `src/core/model.ts` is the only
model the UI knows, and `src/adapters/{komari,nezha,demo}` maps each API onto it.

## Features

- **Fleet at a glance.** Online nodes, bandwidth, traffic, what needs attention and monthly cost.
- **Two home views.** A dense ledger for comparing nodes, or a card grid for
  reading one node at a time. Filter by group and region, sort, and share the filter in the URL.
- **Node pages.** Live CPU / memory / disk / network / load readings, system, network and billing
  descriptions, a 7-day reporting grid, and a Charts section with **Load**, **Latency** and
  **Online** tabs, each latency target with its own colour dot, plus a Peak cut button. When the
  backend reports GPU data, every GPU is listed by name below the processor and each gets its
  own line in the GPU chart next to the CPU card. The Memory card also charts Swap.
- **Nezha online history.** Online rate, online and offline time, last active, daily timeline and
  online/offline periods (1 / 7 / 30 days).
- **Four languages**, light, dark or system appearance.

<p align="center">
  <img src="docs/screenshots/node-charts-light.png" alt="Node page charts" width="880" />
</p>

## Install

**Komari** — Admin panel → Settings → Theme → upload `celadon-komari-v0.2.0.zip` → select
**Celadon**. Details and upgrades: [docs/install-komari.md](docs/install-komari.md).

**Nezha** — unzip `celadon-nezha-v0.2.0.zip`, then mount `celadon-dist/` over the template the
dashboard uses:

```yaml
services:
  dashboard:
    volumes:
      - ./data:/dashboard/data
      - ./celadon-dist:/dashboard/user-dist:ro
```

Then `docker compose up -d`. Options and rollback: [docs/install-nezha.md](docs/install-nezha.md).
On Nezha settings live in `celadon-dist/config.js`; no rebuild is needed.

Every release also attaches `dist.zip`, the frontend archive for Nezha v2.6+ Frontend
Management: the Nezha build under `dist/` with a non-empty `dist/index.html`.

## Settings

| Key | Default | Description |
| --- | --- | --- |
| `defaultAppearance` | `system` | `system`, `light` or `dark` |
| `defaultView` | `ledger` | `ledger` or `cards` |
| `defaultDensity` | `comfortable` | Ledger row height: `comfortable` or `compact` |
| `defaultLanguage` | `auto` | `auto`, `en`, `zh-CN`, `zh-TW` or `ja` |
| `siteTitle` | *(empty)* | Overrides the site name |
| `showOverview` | `true` | Overview band on the home page |
| `showCost` | `true` | Monthly cost, normalised to 30 days: USD in English, CNY in Chinese, daily rates |
| `costRateApiUrl` | Frankfurter | Exchange-rate API, fetched at most once a day and cached in the browser |
| `showGroups` | `true` | Offer the group picker |
| `defaultGrouped` | `false` | Default state of the visitor's "Show by group" button |
| `showRegions` | `true` | Region filter |
| `showBilling` | `true` | Price and expiry on cards and ledger |
| `showOffline` | `true` | List offline nodes |
| `hiddenNodes` | `[]` | Nodes hidden from the home page, search and node switcher |
| `hideAdminEntry` | `false` | Hide the sign-in button |
| `footerNote` | *(empty)* | One line of text in the footer |

## Develop

Node.js 22+ and pnpm.

```bash
pnpm install
pnpm dev:demo        # synthetic fleet, every node state included
pnpm dev             # Komari: proxies /api to CELADON_UPSTREAM
pnpm dev:nezha       # Nezha: proxies /api to CELADON_UPSTREAM
pnpm check           # types, tests, i18n
pnpm build && pnpm check:size && pnpm package
```

Pull requests must follow [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md)
and carry at least one `type:*` label matching Type of Change plus at least one `area:*` label
matching Affected Area; the `PR Template Check` workflow validates the description and labels.
Run the same check locally with:

```bash
PR_LABELS="type:ci,area:scripts" node scripts/check-pr-template.mjs --body-file pr-body.md
```

Architecture, data flow and adding a backend: [docs/architecture.md](docs/architecture.md).
The component layer: [docs/components.md](docs/components.md).

## Credits

Layout and product concept adapted from [zool-theme](https://github.com/foru17/zool-theme)
(MIT) by [@luoleiorg](https://x.com/luoleiorg). Celadon replaces its hand-drawn UI layer with
local shadcn/ui-style components built on [Radix UI](https://www.radix-ui.com) (MIT),
[Tailwind CSS](https://tailwindcss.com) (MIT), [Recharts](https://recharts.org) (MIT),
[lucide](https://lucide.dev) (ISC) icons and [sonner](https://sonner.emilkowal.ski) (MIT)
toasts. Typeface [Inter](https://rsms.me/inter/) (SIL OFL); flags
[flag-icons](https://github.com/lipis/flag-icons) (MIT); system icons
[Simple Icons](https://simpleicons.org) (CC0).

## License

[MIT](LICENSE).
