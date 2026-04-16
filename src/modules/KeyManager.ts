import type { TemplateKey } from '../types/models'
import { createId } from '../utils/id'

const DEFAULT_KEY: TemplateKey = {
  id: createId('key'),
  label: 'Новое поле',
  type: 'text',
  value: '',
}

export const KeyManager = {
  createKey(override: Partial<TemplateKey> = {}): TemplateKey {
    return {
      ...DEFAULT_KEY,
      id: createId('key'),
      ...override,
    }
  },
}
