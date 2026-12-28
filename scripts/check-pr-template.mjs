#!/usr/bin/env node
// Validates a pull request description against .github/PULL_REQUEST_TEMPLATE.md.
// Used by .github/workflows/pr-template-check.yml and runnable locally:
//   node scripts/check-pr-template.mjs --body-file pr-body.md
//   PR_BODY="..." node scripts/check-pr-template.mjs
//   node scripts/check-pr-template.mjs --body-stdin < pr-body.md
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const TEMPLATE_URL = new URL('../.github/PULL_REQUEST_TEMPLATE.md', import.meta.url)

/** Sections that must include at least one ticked option from the template. */
const CHOICE_SECTIONS = [
  'Type of Change',
  'Affected Area',
  'Testing Done',
  'Docs Updated?',
  'Breaking Changes',
  'Accessibility Impact',
]

const CHECKLIST_SECTION = 'Pre-submit Checklist'
const DESCRIPTION_SECTION = 'Description'
const MIN_DESCRIPTION_CHARS = 10

const normalizeNewlines = (value) => String(value ?? '').replace(/\r\n?/g, '\n')

/** Strip leading emoji/symbols and normalize case/whitespace so headings compare reliably. */
function normalizeHeading(raw) {
  return raw
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/\s+/g, ' ')
    .replace(/\s+#+\s*$/, '')
    .trim()
    .toLowerCase()
}

const normalizeItemText = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase()

/** Split Markdown into `##` sections, ignoring headings/fences inside fenced code blocks. */
function parseSections(markdown) {
  const lines = normalizeNewlines(markdown).split('\n')
  const sections = []
  let current = null
  let fence = null
  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/)
    if (fenceMatch) {
      const char = fenceMatch[1][0]
      if (!fence) fence = char
      else if (fence === char) fence = null
      if (current) current.lines.push(line)
      continue
    }
    if (!fence) {
      const headingMatch = line.match(/^##(?!#)\s+(.+?)\s*$/)
      if (headingMatch) {
        current = { heading: headingMatch[1].replace(/\s+#+\s*$/, ''), lines: [] }
        sections.push(current)
        continue
      }
    }
    if (current) current.lines.push(line)
  }
  return sections.map((section) => ({
    heading: section.heading,
    key: normalizeHeading(section.heading),
    content: section.lines.join('\n'),
  }))
}

/** Parse Markdown task-list items (`- [ ]` / `- [x]`) outside fenced code blocks. */
function parseChecklistItems(content) {
  const items = []
  let fence = null
  for (const line of normalizeNewlines(content).split('\n')) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/)
    if (fenceMatch) {
      const char = fenceMatch[1][0]
      if (!fence) fence = char
      else if (fence === char) fence = null
      continue
    }
    if (fence) continue
    const match = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+?)\s*$/)
    if (match) items.push({ checked: match[1].toLowerCase() === 'x', text: match[2] })
  }
  return items
}

const stripHtmlComments = (markdown) => markdown.replace(/<!--[\s\S]*?-->/g, '')

/** A line such as "Fixes #12" or the empty template placeholder "Fixes #" is not a description. */
function isIssueReferenceLine(line) {
  const trimmed = line
    .trim()
    .replace(/^[-*_>\s]+/, '')
    .replace(/[.。]+$/, '')
    .trim()
  return /^(?:fixes|closes|resolves|refs?)\s*#?\s*\d*$/i.test(trimmed)
}

function isSubstantiveDescription(content) {
  const text = stripHtmlComments(normalizeNewlines(content))
    .split('\n')
    .filter((line) => !isIssueReferenceLine(line))
    .join('\n')
  const alphanumeric = text.match(/[\p{L}\p{N}]/gu) ?? []
  return alphanumeric.length >= MIN_DESCRIPTION_CHARS
}

/**
 * Validate a PR body against the template.
 * @param {string} body
 * @param {string} [template] defaults to .github/PULL_REQUEST_TEMPLATE.md
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validatePullRequestTemplate(body, template = readFileSync(TEMPLATE_URL, 'utf8')) {
  const bodyText = normalizeNewlines(body)
  if (!bodyText.trim()) {
    return {
      ok: false,
      errors: ['PR description is empty. Copy .github/PULL_REQUEST_TEMPLATE.md and fill in every required section.'],
    }
  }

  const templateSections = parseSections(template)
  const bodySections = parseSections(bodyText)
  const bodyByKey = new Map()
  for (const section of bodySections) {
    if (!bodyByKey.has(section.key)) bodyByKey.set(section.key, section)
  }
  const templateByKey = new Map(templateSections.map((section) => [section.key, section]))
  const errors = []

  for (const required of templateSections) {
    if (!bodyByKey.has(required.key)) {
      errors.push(`Missing required section heading: "## ${required.heading}"`)
    }
  }

  const description = bodyByKey.get(normalizeHeading(DESCRIPTION_SECTION))
  if (description && !isSubstantiveDescription(description.content)) {
    errors.push(
      `Description: add a substantive description (at least ${MIN_DESCRIPTION_CHARS} letters or digits; template comments and "Fixes #" placeholders do not count).`,
    )
  }

  for (const label of CHOICE_SECTIONS) {
    const key = normalizeHeading(label)
    const section = bodyByKey.get(key)
    if (!section) continue
    const items = parseChecklistItems(section.content)
    if (!items.some((item) => item.checked)) {
      errors.push(`${label}: tick at least one option from the template.`)
    }
  }

  const checklist = bodyByKey.get(normalizeHeading(CHECKLIST_SECTION))
  if (checklist) {
    const expectedTemplate = templateByKey.get(normalizeHeading(CHECKLIST_SECTION))
    const expectedItems = parseChecklistItems(expectedTemplate?.content ?? '')
    const actualItems = parseChecklistItems(checklist.content)
    const actualByText = new Map(actualItems.map((item) => [normalizeItemText(item.text), item]))
    const expectedKeys = new Set(expectedItems.map((item) => normalizeItemText(item.text)))

    if (actualItems.length === 0) {
      errors.push(`${CHECKLIST_SECTION}: no checklist items found; copy every item from the template and tick it.`)
    } else {
      for (const expected of expectedItems) {
        const found = actualByText.get(normalizeItemText(expected.text))
        if (!found) {
          errors.push(`${CHECKLIST_SECTION}: missing item: "${expected.text}"`)
        } else if (!found.checked) {
          errors.push(`${CHECKLIST_SECTION}: item is not checked: "${expected.text}"`)
        }
      }
      for (const item of actualItems) {
        if (!item.checked && !expectedKeys.has(normalizeItemText(item.text))) {
          errors.push(`${CHECKLIST_SECTION}: item is not checked: "${item.text}"`)
        }
      }
    }
  }

  return { ok: errors.length === 0, errors }
}

const USAGE = `Usage:
  node scripts/check-pr-template.mjs --body-file <path|->   Validate a Markdown file (use - for stdin)
  node scripts/check-pr-template.mjs --body-stdin            Validate PR body from stdin
  node scripts/check-pr-template.mjs --body "<markdown>"     Validate a Markdown string
  PR_BODY="<markdown>" node scripts/check-pr-template.mjs    Validate the PR_BODY environment variable

The template is read from .github/PULL_REQUEST_TEMPLATE.md.`

/**
 * @param {string[]} [argv]
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {number} process exit code
 */
export function runCli(argv = process.argv.slice(2), env = process.env) {
  let body
  let template
  const readArgumentValue = (index, flag) => {
    const value = argv[index]
    if (value === undefined) throw new Error(`${flag} requires a value`)
    return value
  }

  try {
    for (let i = 0; i < argv.length; i++) {
      const arg = argv[i]
      if (arg === '--help' || arg === '-h') {
        console.log(USAGE)
        return 0
      } else if (arg === '--body-file') {
        const file = readArgumentValue(++i, arg)
        body = file === '-' ? readFileSync(0, 'utf8') : readFileSync(file, 'utf8')
      } else if (arg === '--body-stdin') {
        body = readFileSync(0, 'utf8')
      } else if (arg === '--body') {
        body = readArgumentValue(++i, arg)
      } else if (arg === '--template') {
        template = readFileSync(readArgumentValue(++i, arg), 'utf8')
      } else {
        console.error(`Unknown argument: ${arg}\n\n${USAGE}`)
        return 2
      }
    }
    if (body === undefined && typeof env.PR_BODY === 'string') body = env.PR_BODY
    if (body === undefined) {
      console.error(`No PR body provided.\n\n${USAGE}`)
      return 2
    }
  } catch (error) {
    console.error(`Failed to read input: ${error instanceof Error ? error.message : String(error)}`)
    return 2
  }

  const result = validatePullRequestTemplate(body, template)
  if (result.ok) {
    console.log('✓ PR description matches .github/PULL_REQUEST_TEMPLATE.md')
    return 0
  }

  console.error(`✗ PR description does not satisfy .github/PULL_REQUEST_TEMPLATE.md (${result.errors.length} issue${result.errors.length === 1 ? '' : 's'}):`)
  for (const error of result.errors) console.error(`  - ${error}`)
  console.error('\nUpdate the PR description to fix the items above; the check re-runs when the PR is edited or updated.')
  return 1
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url
if (isMain) process.exitCode = runCli()
