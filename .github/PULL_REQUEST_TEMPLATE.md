> **Labels required:** apply at least one `type:*` label matching Type of Change and at least one `area:*` label matching Affected Area. The `PR Template Check` workflow validates both labels and this description.

## 📝 Description

<!-- 1–3 sentences: what & why. Link the issue it closes: Fixes #N -->

Fixes #

## 🔖 Type of Change

<!-- Pick one — delete the rest -->

- [ ] 🐛 Bug fix
- [ ] ✨ New feature
- [ ] 💥 Breaking change
- [ ] 📝 Documentation only
- [ ] 🎨 Style / CSS polish
- [ ] ♻️ Refactor
- [ ] ⚡ Performance
- [ ] 🧪 Test / CI only

## 📍 Affected Area

<!-- Pick all that apply -->

- [ ] `src/components/` (UI kit, Radix + Tailwind)
- [ ] `src/app/` (store, router, preferences)
- [ ] `src/core/` (model, formatting, settings)
- [ ] `src/adapters/komari/`
- [ ] `src/adapters/nezha/`
- [ ] `src/adapters/demo/`
- [ ] `src/i18n/` (locales)
- [ ] `src/styles/` (design tokens)
- [ ] `scripts/` (build, size, package)
- [ ] `docs/` / README
- [ ] Other: ___

## 🧪 Testing Done

- [ ] `pnpm check` (typecheck, tests, i18n) passes
- [ ] `pnpm build` passes
- [ ] `pnpm check:size` passes
- [ ] `pnpm package` (if release artifacts changed)
- [ ] Affected pages checked on desktop (≥ 1024px)
- [ ] Affected pages checked on mobile (≤ 480px)
- [ ] Light + dark mode both verified (if visual change)
- [ ] Browser console is clean (no new errors / warnings)
- [ ] Tested with both Komari and Nezha adapters (if relevant)

## 📸 Screenshots

<!-- Required for visual changes; skip if N/A -->

| Before | After |
| --- | --- |
|  |  |

## 📚 Docs Updated?

- [ ] Yes (describe or link)
- [ ] N/A — no public-facing change

## ⚠️ Breaking Changes

- [ ] None
- [ ] Yes — describe migration steps below:

<!-- Users running existing sites must do: -->

## ♿ Accessibility Impact

<!-- Leave "None" unless this PR changes color, focus, keyboard, or screen-reader behavior -->

- [ ] None — no a11y-relevant change
- [ ] Affects color contrast, focus visibility, keyboard navigation, or screen reader semantics
- [ ] Tested with VoiceOver / NVDA / keyboard-only (note result below)

<!-- If "Affects…" is checked, describe what changed and how it was verified. -->

## ✅ Pre-submit Checklist

- [ ] Branch rebased on latest `main` (`git fetch && git rebase origin/main`)
- [ ] Commits are squashed or logically grouped
- [ ] Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
- [ ] One concern per PR — no unrelated changes mixed in
- [ ] No formatting churn (whitespace, line endings, file modes)
- [ ] No generated `dist/` or `release/` files committed
