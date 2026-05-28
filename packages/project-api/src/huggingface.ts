import { resolveHuggingFaceModel } from './supabase.js'

const HF_CHAT_URL = 'https://router.huggingface.co/v1/chat/completions'
const REQUEST_TIMEOUT_MS = Number(process.env.HUGGINGFACE_TIMEOUT_MS ?? 600_000)

export type ChatContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }

export type ChatMessage = {
  role: 'user' | 'assistant' | 'system'
  content: ChatContentPart[]
}

const HF_GATEWAY_ERRORS: Record<number, string> = {
  502: 'Hugging Face gateway error (502). Retry in a minute or use model:id:fastest in Settings → AI.',
  503: 'Hugging Face service unavailable (503). Retry later.',
  504: 'Hugging Face gateway timeout (504). Use a lighter model or add :fastest to the model id, then retry.',
}

function looksLikeHtml(body: string): boolean {
  const s = body.trimStart().slice(0, 200).toLowerCase()
  return s.startsWith('<!doctype') || s.startsWith('<html')
}

function hfErrorMessage(status: number, body: string): string {
  const gateway = HF_GATEWAY_ERRORS[status]
  if (gateway) return gateway

  if (looksLikeHtml(body)) {
    return `Hugging Face returned HTTP ${status}. Retry or change the model in Settings → AI.`
  }

  try {
    const parsed = JSON.parse(body) as {
      error?: { message?: string }
    }
    const msg = parsed.error?.message
    if (msg) return msg
  } catch {
    /* plain text */
  }

  const trimmed = body.trim()
  if (!trimmed) return `HTTP ${status}`
  if (trimmed.length > 500) return `HTTP ${status}: ${trimmed.slice(0, 200)}…`
  return trimmed
}

export function userTextMessage(text: string): ChatMessage {
  return {
    role: 'user',
    content: [{ type: 'text', text }],
  }
}

function normalizeMessages(
  messages: ChatMessage[] | undefined,
  prompt?: string,
): ChatMessage[] {
  if (messages?.length) return messages
  if (prompt?.trim()) return [userTextMessage(prompt)]
  return []
}

function extractMessageContent(
  message: { content?: string | ChatContentPart[] } | undefined,
): string {
  const content = message?.content
  if (typeof content === 'string') return content.trim()
  if (Array.isArray(content)) {
    return content
      .filter((p): p is { type: 'text'; text: string } => p.type === 'text' && !!p.text)
      .map((p) => p.text)
      .join('\n')
      .trim()
  }
  return ''
}

export async function generateChat(
  messages: ChatMessage[],
  modelId: string,
): Promise<string> {
  const { apiKey, model, maxTokens } = await resolveHuggingFaceModel(modelId)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  let res: Response
  try {
    res = await fetch(HF_CHAT_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        stream: false,
        temperature: 1,
        top_p: 0.95,
      }),
    })
  } catch (e: unknown) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error(
        `HuggingFace request timed out after ${Math.round(REQUEST_TIMEOUT_MS / 1000)}s. Try a lower max tokens value in Settings → AI.`,
      )
    }
    throw e
  } finally {
    clearTimeout(timeout)
  }

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`HuggingFace: ${hfErrorMessage(res.status, errText)}`)
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | ChatContentPart[] } }>
    error?: string | { message?: string }
  }

  if (data.error) {
    const msg =
      typeof data.error === 'string' ? data.error : data.error.message ?? 'HuggingFace error'
    throw new Error(msg)
  }

  const text = extractMessageContent(data.choices?.[0]?.message)
  if (text) return text

  throw new Error('HuggingFace returned empty response')
}

export async function generateText(
  messages: ChatMessage[] | undefined,
  modelId: string,
  prompt?: string,
): Promise<string> {
  const normalized = normalizeMessages(messages, prompt)
  if (!normalized.length) {
    throw new Error('messages are required')
  }
  return generateChat(normalized, modelId)
}
