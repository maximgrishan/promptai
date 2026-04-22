import { Fragment, useMemo } from 'react'

import { GeneratorEngine } from '../modules/GeneratorEngine'
import type { PromptTemplate, Site, TemplateKey } from '../types/models'
import { CopyButton } from './CopyButton'

interface SitePromptPreviewListProps {
  site: Site | null
  prompts: PromptTemplate[]
  keys: TemplateKey[]
  searchQuery: string
}

export function SitePromptPreviewList({ site, prompts, keys, searchQuery }: SitePromptPreviewListProps) {
  const siteKeys = useMemo(() => {
    if (!site || !Array.isArray(keys)) return {}
    return GeneratorEngine.buildDictionary(keys, site.placeholders || {})
  }, [site, keys])

  const labelToKeyId = useMemo(() => {
    const map: Record<string, string> = {}
    keys.forEach((key) => {
      if (key.label) {
        map[key.label] = key.id
      }
    })
    return map
  }, [keys])

  const generateTextWithSite = (template: PromptTemplate): string => {
    let content = template.content

    Object.entries(siteKeys).forEach(([key, value]) => {
      const placeholder = `/${key}/`
      content = content.split(placeholder).join(value)
    })

    content = content.replace(/\*\*([^*]+)\*\*/g, (match, rawLabel) => {
      const label = String(rawLabel)
      const keyId = labelToKeyId[label] || label
      const value = siteKeys[keyId]
      return value || match
    })

    return content
  }

  const highlightMatches = (text: string): React.ReactNode => {
    if (!searchQuery.trim()) return text
    const query = searchQuery.trim().toLowerCase()
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
    return parts.map((part, i) => {
      if (part.toLowerCase() === query) {
        return <span key={i} className="search-highlight">{part}</span>
      }
      return part
    })
  }

  const renderTextWithPlaceholders = (text: string, options?: { preserveLineBreaks?: boolean }) => {
    if (!text) return null
    const segments = text.split(/(\/[a-zA-Z0-9_]+\/|\*\*[^*]+\*\*)/g).filter(Boolean)
    return segments.map((segment, index) => {
      const slashMatch = segment.match(/^\/[a-zA-Z0-9_]+\/$/)
      if (slashMatch) {
        const key = slashMatch[0].slice(1, -1)
        const value = siteKeys[key]
        const chipClass = `placeholder-chip ${value ? 'filled' : 'missing'} ${searchQuery.trim() && value?.toLowerCase().includes(searchQuery.trim().toLowerCase()) ? 'search-highlight' : ''}`
        return (
          <span
            key={`placeholder-${key}-${index}`}
            className={chipClass}
            title={value ? `Метка ${key}` : `Метка ${key} не заполнена`}
          >
            {value || `/${key}/`}
          </span>
        )
      }

      const starMatch = segment.match(/^\*\*([^*]+)\*\*$/)
      if (starMatch) {
        const label = starMatch[1]
        const keyId = labelToKeyId[label] || label
        const value = siteKeys[keyId]
        const chipClass = `placeholder-chip ${value ? 'filled' : 'missing'} ${searchQuery.trim() && value?.toLowerCase().includes(searchQuery.trim().toLowerCase()) ? 'search-highlight' : ''}`
        return (
          <span
            key={`placeholder-label-${label}-${index}`}
            className={chipClass}
            title={value ? `Метка ${label}` : `Метка ${label} не заполнена`}
          >
            {value || label}
          </span>
        )
      }

      const textContent = highlightMatches(segment)

      if (!options?.preserveLineBreaks) {
        return <Fragment key={`text-${index}`}>{textContent}</Fragment>
      }

      const lines = segment.split('\n')
      return (
        <Fragment key={`text-${index}`}>
          {lines.map((line, lineIndex) => (
            <Fragment key={`line-${index}-${lineIndex}`}>
              {highlightMatches(line)}
              {lineIndex < lines.length - 1 && <br />}
            </Fragment>
          ))}
        </Fragment>
      )
    })
  }

  if (!site) {
    return (
      <div className="panel empty-state">
        <p className="text-muted">Выберите сайт, чтобы увидеть сгенерированные промпты.</p>
      </div>
    )
  }

  if (prompts.length === 0) {
    return (
      <div className="panel empty-state">
        <p className="text-muted">Добавьте хотя бы один промпт на вкладке «Промпты».</p>
      </div>
    )
  }

  return (
    <div className="prompt-preview-list">
      {prompts.map((prompt) => {
        const generated = generateTextWithSite(prompt)
        const missing = GeneratorEngine.missingPlaceholders(prompt.content, siteKeys)
        const isReady = missing.length === 0

        return (
          <div key={prompt.id} className="prompt-preview-card">
            <div className="prompt-preview-header section-header">
              <div className="prompt-preview-meta section-header__content">
                <p className="text-label">{renderTextWithPlaceholders(prompt.category || '')}</p>
                <h3>{renderTextWithPlaceholders(prompt.title || '')}</h3>
              </div>
              <div className="section-header__actions">
                <CopyButton text={generated} disabled={!generated} />
              </div>
            </div>
            {!isReady && (
              <div className="alert warning">
                <strong>Заполните плейсхолдеры:</strong> {missing.join(', ')}
              </div>
            )}
            <div className="prompt-preview-body">
              <div className="prompt-highlight">
                {renderTextWithPlaceholders(prompt.content, { preserveLineBreaks: true })}
              </div>
              {prompt.notes && (
                <details className="prompt-notes">
                  <summary>Заметка</summary>
                  <div className="prompt-notes-body">
                    {prompt.notes}
                  </div>
                </details>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
