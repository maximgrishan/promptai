export function resultImagesKey(resultKey: string): string {
  return `${resultKey}_IMAGES`
}

export function parseImageList(raw: string | undefined): string[] {
  if (!raw?.trim()) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    }
  } catch {
    /* single value */
  }
  const one = raw.trim()
  if (one.startsWith('data:') || one.startsWith('http://') || one.startsWith('https://')) {
    return [one]
  }
  return []
}

export function serializeImageList(urls: string[]): string {
  return JSON.stringify(urls)
}
