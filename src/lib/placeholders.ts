function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function substitutePlaceholders(
  content: string,
  values: Record<string, string>,
  options?: { html?: boolean },
): string {
  const html = options?.html === true
  let out = content
  for (const [name, value] of Object.entries(values)) {
    if (!name) continue
    const raw = value ?? ''
    const safe = html
      ? escapeHtml(raw).replace(/\r?\n/g, '<br />')
      : raw
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    out = out.replace(new RegExp(`\\*\\*${escaped}\\*\\*`, 'g'), () => safe)
    out = out.replace(new RegExp(`{{\\s*${escaped}\\s*}}`, 'g'), () => safe)
  }
  return out
}

export function formatPlaceholderToken(name: string): string {
  return `**${name}**`
}

export function maskForKey(
  key: string,
  data: Record<string, string>,
  countries: { name: string; phoneFormat: string; zipFormat: string }[],
): string | undefined {
  const match = key.match(/^(.+)_(PHONE|ZIP)$/)
  if (!match) return undefined
  const base = match[1]
  const kind = match[2]
  const countryName = data[base]
  if (!countryName) return undefined
  const c = countries.find((cc) => cc.name === countryName)
  if (!c) return undefined
  return kind === 'PHONE' ? c.phoneFormat : c.zipFormat
}

const BLOCK_TAGS = new Set([
  'P',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'DIV',
  'BLOCKQUOTE',
  'PRE',
])

function walkNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? ''
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return ''

  const el = node as HTMLElement
  const tag = el.tagName

  if (tag === 'BR') return '\n'

  if (tag === 'OL' || tag === 'UL') {
    const ordered = tag === 'OL'
    let i = 1
    const lines: string[] = []
    for (const child of Array.from(el.children)) {
      if (child.tagName === 'LI') {
        const inner = walkNode(child).replace(/\n+$/, '').trim()
        const prefix = ordered ? `${i}. ` : '- '
        lines.push(prefix + inner)
        i++
      } else {
        const text = walkNode(child).trim()
        if (text) lines.push(text)
      }
    }
    return lines.join('\n') + '\n'
  }

  let text = ''
  for (const child of Array.from(el.childNodes)) {
    text += walkNode(child)
  }
  if (BLOCK_TAGS.has(tag)) text += '\n'
  return text
}

export function htmlToPlainText(html: string): string {
  if (typeof document === 'undefined') return html
  const tmp = document.createElement('div')
  tmp.innerHTML = html
  const out = walkNode(tmp)
  return out.replace(/\n{3,}/g, '\n\n').trim()
}
