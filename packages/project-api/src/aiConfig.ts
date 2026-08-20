import { randomUUID } from 'node:crypto'
import { DEFAULT_REPLICATE_MODEL } from './aiDefaults.js'

export interface HuggingFaceModelEntry {
  id: string
  label: string
  model: string
  maxTokens: number
}

function parseMaxTokens(raw: unknown): number {
  if (typeof raw === 'number' && raw > 0) return Math.floor(raw)
  if (typeof raw === 'string' && raw.trim()) {
    const n = Number.parseInt(raw, 10)
    if (n > 0) return n
  }
  return 0
}

function parseModelEntry(raw: unknown): HuggingFaceModelEntry | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const model = String(o.model ?? '').trim()
  const maxTokens = parseMaxTokens(o.maxTokens)
  if (!model || !maxTokens) return null
  const id = String(o.id ?? '').trim() || randomUUID()
  const label = String(o.label ?? '').trim() || model
  return { id, label, model, maxTokens }
}

export function parseHuggingFaceModels(value: Record<string, unknown>): HuggingFaceModelEntry[] {
  if (Array.isArray(value.huggingfaceModels)) {
    return value.huggingfaceModels
      .map(parseModelEntry)
      .filter((m): m is HuggingFaceModelEntry => m !== null)
  }
  const legacyModel = String(value.huggingfaceModel ?? '').trim()
  const legacyMax = parseMaxTokens(value.huggingfaceMaxTokens)
  if (legacyModel && legacyMax) {
    return [{ id: randomUUID(), label: 'Default', model: legacyModel, maxTokens: legacyMax }]
  }
  return []
}

export function parseReplicateModelHint(value: Record<string, unknown>): string {
  const fromSettings = String(value.replicateModelHint ?? '').trim()
  if (fromSettings) return fromSettings
  const fromEnv = process.env.REPLICATE_MODEL_HINT?.trim()
  if (fromEnv) return fromEnv
  return DEFAULT_REPLICATE_MODEL
}
