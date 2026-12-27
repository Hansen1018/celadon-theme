# Celadon

**A calm status page for [Komari](https://github.com/komari-monitor/komari) and
[Nezha](https://github.com/nezhahq/nezha), rebuilt on Ant Design.**

Celadon keeps the layout and information structure of
[zool-theme](https://github.com/foru17/zool-theme): a fleet overview band, a ledger of nodes,
node pages with live and historical charts. The difference is the UI layer: controls, tables,
dialogs, tabs and statistics come from a mature component library instead of hand-drawn pieces.

<p align="center">
  <img src="docs/screenshots/home-light.png" alt="Celadon home page, light" width="880" />
</p>

## Stack

- **Ant Design 6** — Button, Select, Segmented, Tabs, Table, Modal, Descriptions, Statistic,
  Progress, Dropdown, Tag, Skeleton, Empty and more
- **Recharts 3** — all line and area charts
- React 19, TypeScript, Vite 8, Tailwind CSS v4 (layout and design tokens only)
- i18next — English, 简体中文, 繁體中文, 日本語

The theme is a single React app with a thin adapter per backend: `src/core/model.ts` is the only
model the UI knows, and `src/adapters/{komari,nezha,demo}` maps each API onto it.

## Features

- **Fleet at a glance.** Online nodes, bandwidth, traffic, what needs attention and monthly cost.
- **Two home views.** A dense Ant Design Table ledger for comparing nodes, or a card grid for
  reading one node at a time. Filter by group and region, sort, and share the filter in the URL.
- **Node pages.** Live CPU / memory / disk / network / load readings, system, network and billing
  descriptions, a 7-day reporting grid, and a Charts section with **Load**, **Latency** and
  **Online** tabs, each latency target with its own colour dot, plus a Peak cut button.
- **Nezha online history.** Online rate, online and offline time, last active, daily timeline and
  online/offline periods (1 / 7 / 30 days).
- **Four languages**, light, dark or system appearance.

<p align="center">
  <img src="docs/screenshots/node-charts-light.png" alt="Node page charts" width="880" />
</p>

## Install

**Komari** — Admin panel → Settings → Theme → upload `celadon-komari-v0.1.1.zip` → select
**Celadon**. Details and upgrades: [docs/install-komari.md](docs/install-komari.md).

**Nezha** — unzip `celadon-nezha-v0.1.1.zip`, then mount `celadon-dist/` over the template the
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

Architecture, data flow and adding a backend: [docs/architecture.md](docs/architecture.md).
The component layer: [docs/components.md](docs/components.md).

## Credits

Layout and product concept adapted from [zool-theme](https://github.com/foru17/zool-theme)
(MIT) by [@luoleiorg](https://x.com/luoleiorg). Celadon replaces its hand-drawn UI layer with
[Ant Design](https://ant.design) (MIT), [Recharts](https://recharts.org) (MIT) and
[Ant Design Icons](https://ant.design) (MIT). Typeface [Inter](https://rsms.me/inter/) (SIL OFL);
flags [flag-icons](https://github.com/lipis/flag-icons) (MIT); system icons
[Simple Icons](https://simpleicons.org) (CC0).

## License

[MIT](LICENSE).
