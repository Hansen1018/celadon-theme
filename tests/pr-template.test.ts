import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { validatePullRequestTemplate } from '../scripts/check-pr-template.mjs'

const template = readFileSync(new URL('../.github/PULL_REQUEST_TEMPLATE.md', import.meta.url), 'utf8')
const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const validLabels = ['type:test', 'area:scripts', 'area:docs']

const compliantBody = `## 📝 Description

Adds a pull request template validator so every PR has complete context before review.

Fixes #42

## 🔖 Type of Change

- [x] 🧪 Test / CI only

## 📍 Affected Area

- [x] \`scripts/\` (build, size, package)
- [x] \`docs/\` / README

## 🧪 Testing Done

- [x] \`pnpm check\` (typecheck, tests, i18n) passes
- [x] \`pnpm build\` passes

## 📸 Screenshots

N/A — no visual changes.

| Before | After |
| --- | --- |
|  |  |

## 📚 Docs Updated?

- [x] Yes (describe or link)

Updated the contributor docs.

## ⚠️ Breaking Changes

- [x] None

## ♿ Accessibility Impact

- [x] None — no a11y-relevant change

## ✅ Pre-submit Checklist

- [x] Branch rebased on latest \`main\` (\`git fetch && git rebase origin/main\`)
- [x] Commits are squashed or logically grouped
- [x] Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
- [x] One concern per PR — no unrelated changes mixed in
- [x] No formatting churn (whitespace, line endings, file modes)
- [x] No generated \`dist/\` or \`release/\` files committed
`

const validate = (body: string, labels: string | readonly string[] = validLabels) =>
  validatePullRequestTemplate(body, template, { labels })

function sectionContent(markdown: string, headingPart: string): string {
  const lines = markdown.split('\n')
  let start = -1
  let end = lines.length
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('## ')) {
      if (start !== -1) {
        end = i
        break
      }
      if (lines[i].includes(headingPart)) start = i
    }
  }
  if (start === -1) throw new Error(`Section not found: ${headingPart}`)
  return lines.slice(start + 1, end).join('\n')
}

function mutateSection(body: string, headingPart: string, mutate: (content: string) => string): string {
  const lines = body.split('\n')
  let start = -1
  let end = lines.length
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('## ')) {
      if (start !== -1) {
        end = i
        break
      }
      if (lines[i].includes(headingPart)) start = i
    }
  }
  if (start === -1) throw new Error(`Section not found: ${headingPart}`)
  return [...lines.slice(0, start + 1), mutate(lines.slice(start + 1, end).join('\n')), ...lines.slice(end)].join('\n')
}

function selectOnlyOption(content: string, optionText: string): string {
  return content
    .split('\n')
    .map((line) => {
      if (!/^\s*[-*+]\s+\[[ xX]\]/.test(line)) return line
      const checked = line.includes(optionText)
      return line.replace(/\[[ xX]\]/, checked ? '[x]' : '[ ]')
    })
    .join('\n')
}

function runCli(body: string, labels?: string) {
  const env: NodeJS.ProcessEnv = { ...process.env, PR_BODY: body }
  if (labels === undefined) delete env.PR_LABELS
  else env.PR_LABELS = labels
  return spawnSync(process.execPath, ['scripts/check-pr-template.mjs'], { cwd: repoRoot, env, encoding: 'utf8' })
}

describe('validatePullRequestTemplate', () => {
  it('accepts a compliant PR body and labels', () => {
    const result = validate(compliantBody)
    expect(result.errors).toEqual([])
    expect(result.ok).toBe(true)
  })

  it('accepts a body using the untouched template with only the boxes and sections filled', () => {
    // Sanity check that every heading and checklist item in the fixture matches the real template.
    const headings = [...template.matchAll(/^## .+$/gm)].map((m) => m[0])
    for (const heading of headings) expect(compliantBody).toContain(heading)
    const checklist = template.split('## ✅ Pre-submit Checklist')[1]
    const items = [...checklist.matchAll(/^- \[ \] (.+)$/gm)].map((m) => m[1])
    expect(items.length).toBeGreaterThan(0)
    for (const item of items) expect(compliantBody).toContain(`- [x] ${item}`)
  })

  it('fails when the PR body is empty', () => {
    const result = validatePullRequestTemplate('   \n', template)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('PR description is empty')
  })

  it('fails when required section headings are missing', () => {
    const body = compliantBody
      .replace('## 🧪 Testing Done\n', '')
      .replace('## ⚠️ Breaking Changes\n', '')
    const result = validate(body)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Missing required section heading: "## 🧪 Testing Done"')
    expect(result.errors.join('\n')).toContain('Missing required section heading: "## ⚠️ Breaking Changes"')
  })

  it.each([
    ['Type of Change', 'Type of Change'],
    ['Affected Area', 'Affected Area'],
    ['Testing Done', 'Testing Done'],
    ['Docs Updated?', 'Docs Updated?'],
    ['Breaking Changes', 'Breaking Changes'],
    ['Accessibility Impact', 'Accessibility Impact'],
  ])('requires a ticked option in %s', (headingPart, expectedLabel) => {
    const body = mutateSection(compliantBody, headingPart, (content) => content.replace(/- \[x\]/g, '- [ ]'))
    const result = validate(body)
    expect(result.ok).toBe(false)
    expect(result.errors).toContain(`${expectedLabel}: tick at least one option from the template.`)
  })

  it('fails when the Pre-submit Checklist has an unchecked item', () => {
    const body = compliantBody.replace(
      '- [x] One concern per PR — no unrelated changes mixed in',
      '- [ ] One concern per PR — no unrelated changes mixed in',
    )
    const result = validate(body)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain(
      'Pre-submit Checklist: item is not checked: "One concern per PR — no unrelated changes mixed in"',
    )
  })

  it('fails when a template checklist item is removed', () => {
    const body = compliantBody.replace('- [x] No formatting churn (whitespace, line endings, file modes)\n', '')
    const result = validate(body)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain(
      'Pre-submit Checklist: missing item: "No formatting churn (whitespace, line endings, file modes)"',
    )
  })

  it('fails when the Pre-submit Checklist section has no items', () => {
    const body = mutateSection(compliantBody, 'Pre-submit Checklist', () => '\n')
    const result = validate(body)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Pre-submit Checklist: no checklist items found')
  })

  it('rejects the untouched template with empty Description and no selections', () => {
    const result = validate(template)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Description: add a substantive description')
    expect(result.errors.join('\n')).toContain('Type of Change: tick at least one option')
    expect(result.errors.join('\n')).toContain('Pre-submit Checklist: item is not checked')
  })

  it('rejects a Description that only has comments and a Fixes placeholder', () => {
    const body = mutateSection(compliantBody, 'Description', () => '\n<!-- 1–3 sentences: what & why. -->\n\nFixes #\n')
    const result = validate(body)
    expect(result.ok).toBe(false)
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0]).toContain('Description: add a substantive description')
  })

  it('allows an issue link after a substantive description', () => {
    const body = mutateSection(
      compliantBody,
      'Description',
      () => '\nFixes the template validator accepting an empty PR.\n\nFixes #42\n',
    )
    const result = validate(body)
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it('ignores headings and checkboxes inside fenced code blocks', () => {
    const body = compliantBody.replace(
      '## 📸 Screenshots\n',
      '## 📸 Screenshots\n\n```md\n## ⚠️ Breaking Changes\n- [ ] not a real section\n```\n',
    )
    const result = validate(body)
    expect(result.ok).toBe(true)
  })

  it('fails when the PR has no labels', () => {
    const result = validate(compliantBody, [])
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Missing type:* label')
    expect(result.errors.join('\n')).toContain('Missing area:* label')
  })

  it('fails when the type or area label category is missing', () => {
    const typeOnly = validate(compliantBody, ['type:test'])
    expect(typeOnly.ok).toBe(false)
    expect(typeOnly.errors.join('\n')).toContain('Missing area:* label')

    const areaOnly = validate(compliantBody, ['area:scripts'])
    expect(areaOnly.ok).toBe(false)
    expect(areaOnly.errors.join('\n')).toContain('Missing type:* label')
  })

  it('fails when the type label does not match the ticked Type of Change', () => {
    const result = validate(compliantBody, ['type:bug', 'area:scripts'])
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Type label mismatch')
    expect(result.errors.join('\n')).toContain('"type:bug"')
    expect(result.errors.join('\n')).toContain('"type:test"')
    expect(result.errors.join('\n')).toContain('"type:ci"')
  })

  it('fails when no area label matches a ticked Affected Area', () => {
    const result = validate(compliantBody, ['type:test', 'area:components'])
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Area label mismatch')
    expect(result.errors.join('\n')).toContain('"area:components"')
    expect(result.errors.join('\n')).toContain('"area:scripts"')
    expect(result.errors.join('\n')).toContain('"area:docs"')
  })

  it('accepts matching type and area labels from a comma-separated list', () => {
    expect(validatePullRequestTemplate(compliantBody, template, { labels: 'type:ci, area:scripts' })).toEqual({
      ok: true,
      errors: [],
    })
    expect(validatePullRequestTemplate(compliantBody, template, { labels: ' TYPE:TEST , AREA:DOCS ' })).toEqual({
      ok: true,
      errors: [],
    })
  })

  it.each([
    ['🐛 Bug fix', 'type:bug'],
    ['✨ New feature', 'type:feature'],
    ['💥 Breaking change', 'type:breaking'],
    ['📝 Documentation only', 'type:docs'],
    ['🎨 Style / CSS polish', 'type:style'],
    ['♻️ Refactor', 'type:refactor'],
    ['⚡ Performance', 'type:perf'],
    ['🧪 Test / CI only', 'type:test'],
    ['🧪 Test / CI only', 'type:ci'],
  ])('maps Type of Change %s to %s', (option, label) => {
    const body = mutateSection(compliantBody, 'Type of Change', () =>
      selectOnlyOption(sectionContent(template, 'Type of Change'), option),
    )
    const result = validate(body, [label, 'area:scripts'])
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it.each([
    ['src/components/', 'area:components'],
    ['src/app/', 'area:app'],
    ['src/core/', 'area:core'],
    ['src/adapters/komari/', 'area:komari'],
    ['src/adapters/nezha/', 'area:nezha'],
    ['src/adapters/demo/', 'area:demo'],
    ['src/i18n/', 'area:i18n'],
    ['src/styles/', 'area:styles'],
    ['scripts/', 'area:scripts'],
    ['docs/', 'area:docs'],
  ])('maps Affected Area %s to %s', (option, label) => {
    const body = mutateSection(compliantBody, 'Affected Area', () =>
      selectOnlyOption(sectionContent(template, 'Affected Area'), option),
    )
    const result = validate(body, ['type:test', label])
    expect(result).toEqual({ ok: true, errors: [] })
  })
})

describe('check-pr-template CLI', () => {
  it('accepts PR_LABELS as comma-separated label names', () => {
    const result = runCli(compliantBody, 'type:test, area:scripts')
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('PR description and labels match')
  })

  it('fails when PR_LABELS is missing and names the missing label categories', () => {
    const result = runCli(compliantBody)
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Missing type:* label')
    expect(result.stderr).toContain('Missing area:* label')
  })
})
