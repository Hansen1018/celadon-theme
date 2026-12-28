import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { validatePullRequestTemplate } from '../scripts/check-pr-template.mjs'

const template = readFileSync(new URL('../.github/PULL_REQUEST_TEMPLATE.md', import.meta.url), 'utf8')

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

describe('validatePullRequestTemplate', () => {
  it('accepts a compliant PR body', () => {
    const result = validatePullRequestTemplate(compliantBody, template)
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
    const result = validatePullRequestTemplate(body, template)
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
    const result = validatePullRequestTemplate(body, template)
    expect(result.ok).toBe(false)
    expect(result.errors).toContain(`${expectedLabel}: tick at least one option from the template.`)
  })

  it('fails when the Pre-submit Checklist has an unchecked item', () => {
    const body = compliantBody.replace(
      '- [x] One concern per PR — no unrelated changes mixed in',
      '- [ ] One concern per PR — no unrelated changes mixed in',
    )
    const result = validatePullRequestTemplate(body, template)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain(
      'Pre-submit Checklist: item is not checked: "One concern per PR — no unrelated changes mixed in"',
    )
  })

  it('fails when a template checklist item is removed', () => {
    const body = compliantBody.replace('- [x] No formatting churn (whitespace, line endings, file modes)\n', '')
    const result = validatePullRequestTemplate(body, template)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain(
      'Pre-submit Checklist: missing item: "No formatting churn (whitespace, line endings, file modes)"',
    )
  })

  it('fails when the Pre-submit Checklist section has no items', () => {
    const body = mutateSection(compliantBody, 'Pre-submit Checklist', () => '\n')
    const result = validatePullRequestTemplate(body, template)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Pre-submit Checklist: no checklist items found')
  })

  it('rejects the untouched template with empty Description and no selections', () => {
    const result = validatePullRequestTemplate(template, template)
    expect(result.ok).toBe(false)
    expect(result.errors.join('\n')).toContain('Description: add a substantive description')
    expect(result.errors.join('\n')).toContain('Type of Change: tick at least one option')
    expect(result.errors.join('\n')).toContain('Pre-submit Checklist: item is not checked')
  })

  it('rejects a Description that only has comments and a Fixes placeholder', () => {
    const body = mutateSection(compliantBody, 'Description', () => '\n<!-- 1–3 sentences: what & why. -->\n\nFixes #\n')
    const result = validatePullRequestTemplate(body, template)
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
    const result = validatePullRequestTemplate(body, template)
    expect(result).toEqual({ ok: true, errors: [] })
  })

  it('ignores headings and checkboxes inside fenced code blocks', () => {
    const body = compliantBody.replace(
      '## 📸 Screenshots\n',
      '## 📸 Screenshots\n\n```md\n## ⚠️ Breaking Changes\n- [ ] not a real section\n```\n',
    )
    const result = validatePullRequestTemplate(body, template)
    expect(result.ok).toBe(true)
  })
})
