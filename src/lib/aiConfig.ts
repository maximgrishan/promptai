import type { AiConfig, HuggingFaceModel } from '../types/domain'
import { defaultAiConfig } from '../types/domain'
import { DEFAULT_REPLICATE_MODEL } from './aiDefaults'
import { genId } from './steps'

function parseMaxTokens(raw: unknown): number {
  if (typeof raw === 'number' && raw > 0) return Math.floor(raw)
  if (typeof raw === 'string' && raw.trim()) {
    const n = Number.parseInt(raw, 10)
    if (n > 0) return n
  }
  return 0
}

function parseModelEntry(raw: unknown): HuggingFaceModel | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>
  const model = String(o.model ?? '').trim()
  const maxTokens = parseMaxTokens(o.maxTokens)
  if (!model || !maxTokens) return null
  const id = String(o.id ?? '').trim() || genId()
  const label = String(o.label ?? '').trim() || model
  return { id, label, model, maxTokens }
}

export function normalizeAiConfig(raw: unknown): AiConfig {
  const base = defaultAiConfig()
  if (!raw || typeof raw !== 'object') return base
  const v = raw as Record<string, unknown>

  let huggingfaceModels: HuggingFaceModel[] = []
  if (Array.isArray(v.huggingfaceModels)) {
    huggingfaceModels = v.huggingfaceModels
      .map(parseModelEntry)
      .filter((m): m is HuggingFaceModel => m !== null)
  } else if (v.huggingfaceModel) {
    const legacyModel = String(v.huggingfaceModel).trim()
    const legacyMax = parseMaxTokens(v.huggingfaceMaxTokens)
    if (legacyModel && legacyMax) {
      huggingfaceModels = [
        { id: genId(), label: 'Default', model: legacyModel, maxTokens: legacyMax },
      ]
    }
  }

  return {
    huggingfaceApiKey: String(v.huggingfaceApiKey ?? '').trim(),
    huggingfaceModels,
    replicateModelHint: String(v.replicateModelHint ?? '').trim() || DEFAULT_REPLICATE_MODEL,
    projectApiPublicUrl: String(v.projectApiPublicUrl ?? '').trim(),
    mcpApiKey: String(v.mcpApiKey ?? '').trim(),
  }
}

export function huggingFaceModelOptions(models: HuggingFaceModel[]) {
  return models.map((m) => ({
    value: m.id,
    label: m.label || m.model,
  }))
}
