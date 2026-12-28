<p align="center">
  <img src="docs/brand/banner.png" alt="Celadon 青瓷 — 为 Komari 与 Nezha 打造的平静状态页主题" width="100%" />
</p>

# Celadon 青瓷

**为 [Komari](https://github.com/komari-monitor/komari) 和 [Nezha](https://github.com/nezhahq/nezha)
打造的平静状态页主题，使用基于 Radix UI 与 Tailwind CSS v4 的本地 shadcn/ui 风格组件实现。**

Celadon 沿用 [zool-theme](https://github.com/foru17/zool-theme) 的布局与信息结构：顶部总览带、
节点台账、节点详情页以及实时和历史图表。不同之处在于 UI 层——仓库内基于 Radix 基础组件与
Tailwind CSS v4 实现的 shadcn/ui 风格组件套件，提供可访问的键盘、焦点与浮层行为，而不是引入
重型运行时组件库。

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
  <a href="README.md">English</a> · 简体中文
</p>

<p align="center">
  <img src="docs/screenshots/home-light.png" alt="Celadon 首页，浅色" width="880" />
</p>

## 技术栈

- **本地 shadcn/ui 风格组件**：`src/components/ui/` 中的 Button、Select、MultiSelect、
  Segmented、Tabs、Table、Dialog、Dropdown、Popover、Tooltip、Checkbox、Switch、
  Descriptions、Statistic、Progress、Badge、Skeleton、Empty，样式使用 Tailwind CSS v4
- **Radix UI**：为本地组件提供可访问的 Dialog、Popover、Dropdown Menu、Tabs、Checkbox、
  Switch 与 Tooltip 基础能力
- **Recharts 3**：所有折线图与面积图
- React 19、TypeScript、Vite 8、Tailwind CSS v4、lucide-react 图标、sonner 提示
- i18next：English、简体中文、繁體中文、日本語

主题是一个 React 应用加每后端一个薄适配器：UI 只认识 `src/core/model.ts`，
`src/adapters/{komari,nezha,demo}` 把各自的 API 映射成这个模型。

## 功能

- **一眼看全**：在线节点、带宽、流量、需要注意的节点和月度成本。
- **两种首页视图**：密集台账适合多节点比对，卡片视图适合单节点浏览；支持分组、
  地区筛选和排序，筛选条件会同步到 URL。
- **节点详情**：CPU / 内存 / 磁盘 / 网络 / 负载、系统 / 网络 / 账单信息、7 天上报网格，以及
  **负载 / 延迟 / 在线** 三个图表的 Charts 区，延迟目标各有颜色圆点，并支持「消峰」。
  当后端上报 GPU 数据时，处理器下方逐个列出显卡名称与使用率，CPU 卡片右侧的 GPU 图表
  也为每张卡画一条曲线；内存卡片同时显示 Swap。
- **Nezha 在线历史**：在线率、在线/离线时长、最后活跃、每日在线时间线、在线/离线时段
  （1 / 7 / 30 天）。
- **四种语言**，浅色 / 深色 / 跟随系统。

<p align="center">
  <img src="docs/screenshots/node-charts-light.png" alt="节点图表" width="880" />
</p>

## 安装

**Komari** — 管理后台 → 设置 → 主题 → 上传 `celadon-komari-v0.1.1.zip` → 选择 **Celadon**。
详见 [docs/install-komari.md](docs/install-komari.md)。

**Nezha** — 解压 `celadon-nezha-v0.1.1.zip`，把 `celadon-dist/` 挂载到 dashboard 使用的模板目录：

```yaml
services:
  dashboard:
    volumes:
      - ./data:/dashboard/data
      - ./celadon-dist:/dashboard/user-dist:ro
```

然后 `docker compose up -d`。详见 [docs/install-nezha.md](docs/install-nezha.md)。
Nezha 的设置在 `celadon-dist/config.js`，无需重新构建。

每个 Release 也会附带 `dist.zip`，供 Nezha v2.6+ 内置的「前端管理」使用：Nezha 构建
位于 `dist/`，内含非空的 `dist/index.html`。

## 设置

| 键 | 默认 | 说明 |
| --- | --- | --- |
| `defaultAppearance` | `system` | `system`、`light` 或 `dark` |
| `defaultView` | `ledger` | `ledger` 或 `cards` |
| `defaultDensity` | `comfortable` | 台账行高：`comfortable` 或 `compact` |
| `defaultLanguage` | `auto` | `auto`、`en`、`zh-CN`、`zh-TW` 或 `ja` |
| `siteTitle` | *空* | 覆盖站点名称 |
| `showOverview` | `true` | 首页总览带 |
| `showCost` | `true` | 按月成本汇总，折算 30 天：英文为美元、中文为人民币，汇率每日更新 |
| `costRateApiUrl` | Frankfurter | 汇率接口，每天最多请求一次并缓存在浏览器 |
| `showGroups` | `true` | 显示分组选择 |
| `defaultGrouped` | `false` | “按分组展示”按钮的默认状态 |
| `showRegions` | `true` | 地区筛选 |
| `showBilling` | `true` | 卡片与台账显示价格和到期 |
| `showOffline` | `true` | 列出离线节点 |
| `hiddenNodes` | `[]` | 在首页、搜索和切换器中隐藏的节点 |
| `hideAdminEntry` | `false` | 隐藏登录按钮 |
| `footerNote` | *空* | 页脚一行文字 |

## 开发

Node.js 22+ 和 pnpm。

```bash
pnpm install
pnpm dev:demo        # 合成数据，覆盖全部节点状态
pnpm dev             # Komari：把 /api 代理到 CELADON_UPSTREAM
pnpm dev:nezha       # Nezha：把 /api 代理到 CELADON_UPSTREAM
pnpm check           # 类型、测试、i18n
pnpm build && pnpm check:size && pnpm package
```

提交 Pull Request 时请遵循 [`.github/PULL_REQUEST_TEMPLATE.md`](.github/PULL_REQUEST_TEMPLATE.md)，
并至少添加一个与 Type of Change 匹配的 `type:*` 标签，以及至少一个与 Affected Area 匹配的
`area:*` 标签；`PR Template Check` 工作流会检查描述和标签。可在本地运行同样的检查：

```bash
PR_LABELS="type:ci,area:scripts" node scripts/check-pr-template.mjs --body-file pr-body.md
```

架构、数据流与新增后端：[docs/architecture.md](docs/architecture.md)；
组件层：[docs/components.md](docs/components.md)。

## 致谢

布局与产品概念取自 [zool-theme](https://github.com/foru17/zool-theme)（MIT，
[@luoleiorg](https://x.com/luoleiorg)）。Celadon 把手写 UI 层换成基于
[Radix UI](https://www.radix-ui.com)（MIT）与 [Tailwind CSS](https://tailwindcss.com)（MIT）
的本地 shadcn/ui 风格组件，并配合 [Recharts](https://recharts.org)（MIT）、
[lucide](https://lucide.dev)（ISC）图标与 [sonner](https://sonner.emilkowal.ski)（MIT）提示。
字体 [Inter](https://rsms.me/inter/)（SIL OFL）；国旗
[flag-icons](https://github.com/lipis/flag-icons)（MIT）；系统图标
[Simple Icons](https://simpleicons.org)（CC0）。

## 许可

[MIT](LICENSE)。
