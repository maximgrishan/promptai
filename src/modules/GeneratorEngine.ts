import type { PromptTemplate, TemplateKey } from '../types/models'

const placeholderPattern = /\*\*(.*?)\*\*/g

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]/gi, '')
    .trim()

export class GeneratorEngine {
  static buildDictionary(keys: TemplateKey[], placeholders: Record<string, string>): Record<string, string> {
    const dictionary: Record<string, string> = {}
    
    if (!Array.isArray(keys)) {
      console.warn('Keys parameter is not an array', keys)
      return dictionary
    }
    
    keys.forEach(key => {
      dictionary[key.id] = placeholders[key.id] || ''
    })
    
    return dictionary
  }

  static applyPlaceholders(template: PromptTemplate, keys: Record<string, string>): string {
    let content = template.content
    Object.entries(keys).forEach(([key, value]) => {
      const placeholder = `\\${key}\\`
      content = content.split(placeholder).join(value)
    })
    return content
  }

  static extractPlaceholders(content: string): string[] {
    const matches = content.match(/\\([a-zA-Z0-9_]+)\\/g) || []
    return [...new Set(matches.map(match => match.slice(1, -1)))]
  }

  static placeholdersSatisfied(content: string, keys: Record<string, string>): boolean {
    const placeholders = this.extractPlaceholders(content)
    return placeholders.every(ph => ph in keys && keys[ph] !== '')
  }

  static missingPlaceholders(content: string, keys: Record<string, string>): string[] {
    const placeholders = this.extractPlaceholders(content)
    return placeholders.filter(ph => !(ph in keys) || keys[ph] === '')
  }
}
