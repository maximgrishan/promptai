import type { PromptTemplate } from '../types/models'
import { createId } from '../utils/id'

const DEFAULT_PROMPT: PromptTemplate = {
  id: createId('prompt'),
  title: 'Новый промпт',
  category: 'General',
  content: '',
}

const normalizeCategory = (value?: string) => value?.trim() || 'General'

export const PromptManager = {
  createPrompt(override: Partial<PromptTemplate> = {}): PromptTemplate {
    return {
      ...DEFAULT_PROMPT,
      id: createId('prompt'),
      ...override,
      category: normalizeCategory(override.category ?? DEFAULT_PROMPT.category),
    }
  },

  duplicatePrompt(source: PromptTemplate): PromptTemplate {
    return {
      ...source,
      id: createId('prompt'),
      title: `${source.title} (копия)`,
    }
  },

  sort(prompts: PromptTemplate[]): PromptTemplate[] {
    return [...prompts].sort((a, b) => a.title.localeCompare(b.title, 'ru'))
  },
}
