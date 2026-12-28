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
const TYPE_SECTION = 'Type of Change'
const AREA_SECTION = 'Affected Area'
const MIN_DESCRIPTION_CHARS = 10

/** Map each Type of Change option to the label(s) that satisfy it. */
const TYPE_OPTION_LABELS = [
  { match: 'bug fix', labels: ['type:bug'] },
  { match: 'new feature', labels: ['type:feature'] },
  { match: 'breaking change', labels: ['type:breaking'] },
  { match: 'documentation only', labels: ['type:docs'] },
  { match: 'style / css polish', labels: ['type:style'] },
  { match: 'refactor', labels: ['type:refactor'] },
  { match: 'performance', labels: ['type:perf'] },
  { match: 'test / ci only', labels: ['type:test', 'type:ci'] },
]

/** Map each Affected Area option to its area:* label. */
const AREA_OPTION_LABELS = [
  { match: 'src/components/', labels: ['area:components'] },
  { match: 'src/app/', labels: ['area:app'] },
  { match: 'src/core/', labels: ['area:core'] },
  { match: 'src/adapters/komari/', labels: ['area:komari'] },
  { match: 'src/adapters/nezha/', labels: ['area:nezha'] },
  { match: 'src/adapters/demo/', labels: ['area:demo'] },
  { match: 'src/i18n/', labels: ['area:i18n'] },
  { match: 'src/styles/', labels: ['area:styles'] },
  { match: 'scripts/', labels: ['area:scripts'] },
  { match: 'docs/', labels: ['area:docs'] },
]

const AVAILABLE_TYPE_LABELS = TYPE_OPTION_LABELS.flatMap((option) => option.labels)
const AVAILABLE_AREA_LABELS = AREA_OPTION_LABELS.flatMap((option) => option.labels)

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

/** Normalize option text for label mapping: drop markdown decoration and emoji, collapse spaces. */
function normalizeOptionText(text) {
  return normalizeNewlines(text)
    .replace(/[`*_~]/g, '')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Parse comma-separated PR_LABELS or an array of label names into a clean list. */
function parseLabelList(input) {
  const values = Array.isArray(input) ? input : normalizeNewlines(input).split(',')
  const seen = new Set()
  const labels = []
  for (const value of values) {
    const label = String(value ?? '').trim()
    if (!label) continue
    const key = label.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    labels.push(label)
  }
  return labels
}

function mapTickedOptions(items, optionLabels) {
  const allowed = new Set()
  let other = false
  const ticked = []
  for (const item of items) {
    ticked.push(item.text.trim())
    const normalized = normalizeOptionText(item.text)
    const match = optionLabels.find((entry) => normalized.includes(entry.match))
    if (match) {
      for (const label of match.labels) allowed.add(label)
    } else if (/^other\b/.test(normalized)) {
      other = true
    }
  }
  return { allowed, other, ticked }
}

function validateLabels(bodyByKey, rawLabels, errors) {
  const labels = parseLabelList(rawLabels)
  const lowered = labels.map((label) => label.toLowerCase())
  const typeLabels = lowered.filter((label) => label.startsWith('type:'))
  const areaLabels = lowered.filter((label) => label.startsWith('area:'))

  const typeSection = bodyByKey.get(normalizeHeading(TYPE_SECTION))
  const typeItems = parseChecklistItems(typeSection?.content ?? '').filter((item) => item.checked)
  const typeMapping = mapTickedOptions(typeItems, TYPE_OPTION_LABELS)
  const expectedTypes = [...typeMapping.allowed]

  if (typeLabels.length === 0) {
    if (expectedTypes.length > 0) {
      errors.push(
        `Missing type:* label: add ${expectedTypes.map((label) => `"${label}"`).join(' or ')} to match the ticked ${TYPE_SECTION} (${typeMapping.ticked.join('; ')}).`,
      )
    } else {
      errors.push(
        `Missing type:* label: add one of ${AVAILABLE_TYPE_LABELS.map((label) => `"${label}"`).join(', ')} matching the ticked ${TYPE_SECTION}.`,
      )
    }
  } else if (typeMapping.ticked.length > 0) {
    if (expectedTypes.length === 0) {
      errors.push(
        `Type label mismatch: could not map the ticked ${TYPE_SECTION} (${typeMapping.ticked.join('; ')}) to a type:* label. Use one of: ${AVAILABLE_TYPE_LABELS.join(', ')}.`,
      )
    } else {
      const mismatched = typeLabels.filter((label) => !typeMapping.allowed.has(label))
      if (mismatched.length > 0) {
        errors.push(
          `Type label mismatch: ticked ${TYPE_SECTION} (${typeMapping.ticked.join('; ')}) requires ${expectedTypes.map((label) => `"${label}"`).join(' or ')}, but the PR has ${typeLabels.map((label) => `"${label}"`).join(', ')}. Update the PR label(s) or the ${TYPE_SECTION} selection.`,
        )
      }
    }
  }

  const areaSection = bodyByKey.get(normalizeHeading(AREA_SECTION))
  const areaItems = parseChecklistItems(areaSection?.content ?? '').filter((item) => item.checked)
  const areaMapping = mapTickedOptions(areaItems, AREA_OPTION_LABELS)
  const expectedAreas = [...areaMapping.allowed]

  if (areaLabels.length === 0) {
    if (expectedAreas.length > 0) {
      errors.push(
        `Missing area:* label: add at least one of ${expectedAreas.map((label) => `"${label}"`).join(', ')} matching the ticked ${AREA_SECTION} (${areaMapping.ticked.join('; ')}).`,
      )
    } else {
      errors.push(
        `Missing area:* label: add at least one of ${AVAILABLE_AREA_LABELS.map((label) => `"${label}"`).join(', ')} matching a ticked ${AREA_SECTION}.`,
      )
    }
  } else if (areaMapping.ticked.length > 0 && !areaMapping.other) {
    if (expectedAreas.length > 0) {
      const matching = areaLabels.filter((label) => areaMapping.allowed.has(label))
      if (matching.length === 0) {
        errors.push(
          `Area label mismatch: ticked ${AREA_SECTION} (${areaMapping.ticked.join('; ')}) expects at least one of ${expectedAreas.map((label) => `"${label}"`).join(', ')}, but the PR has ${areaLabels.map((label) => `"${label}"`).join(', ')}. Update the PR label(s) or the ${AREA_SECTION} selection.`,
        )
      }
    } else {
      errors.push(
        `Area label mismatch: none of the ticked ${AREA_SECTION} options map to an area:* label. Tick the matching specific areas or add the appropriate area:* label.`,
      )
    }
  }
}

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
 * Validate a PR body and its labels against the template.
 * @param {string} body
 * @param {string} [template] defaults to .github/PULL_REQUEST_TEMPLATE.md
 * @param {{ labels?: string | readonly string[] } | string | readonly string[]} [options]
 * @returns {{ ok: boolean, errors: string[] }}
 */
export function validatePullRequestTemplate(body, template = readFileSync(TEMPLATE_URL, 'utf8'), options = {}) {
  const labels =
    typeof options === 'string' || Array.isArray(options) ? options : (options?.labels ?? '')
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

  validateLabels(bodyByKey, labels, errors)

  return { ok: errors.length === 0, errors }
}

const USAGE = `Usage:
  node scripts/check-pr-template.mjs --body-file <path|->   Validate a Markdown file (use - for stdin)
  node scripts/check-pr-template.mjs --body-stdin            Validate PR body from stdin
  node scripts/check-pr-template.mjs --body "<markdown>"     Validate a Markdown string
  PR_BODY="<markdown>" PR_LABELS="type:refactor,area:components" node scripts/check-pr-template.mjs
    Validate the PR_BODY and comma-separated PR_LABELS environment variables
  --labels "type:refactor,area:components"                   Override comma-separated PR labels for any input mode

At least one type:* label matching the ticked Type of Change and at least one area:* label
matching a ticked Affected Area are required. The template is read from
.github/PULL_REQUEST_TEMPLATE.md.`

/**
 * @param {string[]} [argv]
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {number} process exit code
 */
export function runCli(argv = process.argv.slice(2), env = process.env) {
  let body
  let template
  let labels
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
      } else if (arg === '--labels') {
        labels = readArgumentValue(++i, arg)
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
    if (labels === undefined && typeof env.PR_LABELS === 'string') labels = env.PR_LABELS
  } catch (error) {
    console.error(`Failed to read input: ${error instanceof Error ? error.message : String(error)}`)
    return 2
  }

  const result = validatePullRequestTemplate(body, template, { labels: labels ?? '' })
  if (result.ok) {
    console.log('✓ PR description and labels match .github/PULL_REQUEST_TEMPLATE.md')
    return 0
  }

  console.error(`✗ PR description and labels do not satisfy .github/PULL_REQUEST_TEMPLATE.md (${result.errors.length} issue${result.errors.length === 1 ? '' : 's'}):`)
  for (const error of result.errors) console.error(`  - ${error}`)
  console.error('\nUpdate the PR description and labels to fix the items above; the check re-runs when the PR is edited, labeled or updated.')
  return 1
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url
if (isMain) process.exitCode = runCli()
