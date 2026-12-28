/** Filter select options by whitespace-separated terms matched against label and title. */
export function filterOptions<T extends { label: string; title?: string }>(options: T[], query: string): T[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return options
  return options.filter((option) => {
    const haystack = `${option.label} ${option.title ?? ''}`.toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}

/** Next selectable index from `start`, wrapping around and skipping disabled options. */
export function enabledIndex(options: readonly { disabled?: boolean }[], start: number, direction: 1 | -1): number {
  const count = options.length
  for (let step = 0; step < count; step++) {
    const index = (((start + direction * step) % count) + count) % count
    if (!options[index]?.disabled) return index
  }
  return -1
}
