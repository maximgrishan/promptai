function apiBase(): string {
  return (import.meta.env.VITE_PROJECT_API_URL ?? '').replace(/\/$/, '')
}

function apiPath(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  const base = apiBase()
  return base ? `${base}${normalized}` : normalized
}

function headers(json = true): HeadersInit {
  const h: Record<string, string> = {}
  if (json) h['Content-Type'] = 'application/json'
  const key = import.meta.env.VITE_PROJECT_API_SECRET
  if (key) h['x-api-key'] = key
  return h
}

function archiveFilenameFromDisposition(header: string | null): string | null {
  if (!header) return null
  const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(header)
  return match?.[1]?.replace(/"/g, '').trim() ?? null
}

async function parse<T>(res: Response): Promise<T> {
  const raw = await res.text()
  let data: Record<string, unknown> = {}
  if (raw) {
    try {
      data = JSON.parse(raw) as Record<string, unknown>
    } catch {
      /* proxy or gateway HTML */
    }
  }
  if (!res.ok) {
    const apiError = typeof data.error === 'string' ? data.error : ''
    if (apiError) throw new Error(apiError)
    if (res.status >= 500 && !raw.trim()) {
      throw new Error('Project API is not running. Start it: npm run api:dev')
    }
    throw new Error(raw.trim() || res.statusText)
  }
  return data as T
}

export async function listSiteTemplates(): Promise<string[]> {
  const res = await fetch(apiPath('/api/templates'), { headers: headers() })
  const data = await parse<{ templates: string[] }>(res)
  return data.templates ?? []
}

export async function prepareProject(projectId: string, clean = false, templateId?: string | null) {
  const res = await fetch(apiPath(`/api/projects/${projectId}/prepare`), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ clean, templateId: templateId || undefined }),
  })
  return parse<{ ok: boolean; path: string }>(res)
}

export async function getPrepareStatus(projectId: string) {
  const res = await fetch(apiPath(`/api/projects/${projectId}/status`), {
    headers: headers(),
  })
  return parse<{ prepareStatus: string; path: string | null }>(res)
}

export async function downloadProjectArchive(
  projectId: string,
  fallbackFilename = 'project.zip',
): Promise<void> {
  const res = await fetch(apiPath(`/api/projects/${projectId}/archive`), {
    headers: headers(false),
  })
  if (!res.ok) {
    const raw = await res.text()
    let message = raw.trim() || res.statusText
    try {
      const data = JSON.parse(raw) as { error?: string }
      if (data.error) message = data.error
    } catch {
      /* not json */
    }
    throw new Error(message)
  }
  const blob = await res.blob()
  const name =
    archiveFilenameFromDisposition(res.headers.get('Content-Disposition')) ?? fallbackFilename
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }

export type ChatMessage = {
  role: 'user' | 'assistant' | 'system'
  content: ChatContentPart[]
}

export function userTextMessage(text: string): ChatMessage {
  return {
    role: 'user',
    content: [{ type: 'text', text }],
  }
}

export async function generateChat(messages: ChatMessage[], modelId: string) {
  const res = await fetch(apiPath('/api/ai/generate'), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ messages, modelId }),
  })
  return parse<{ text: string }>(res)
}

export async function generateText(text: string, modelId: string) {
  return generateChat([userTextMessage(text)], modelId)
}

export function userVisionMessage(text: string, imageUrls: string[]): ChatMessage {
  const content: ChatContentPart[] = [{ type: 'text', text }]
  for (const url of imageUrls) {
    if (url.trim()) content.push({ type: 'image_url', image_url: { url: url.trim() } })
  }
  return { role: 'user', content }
}
