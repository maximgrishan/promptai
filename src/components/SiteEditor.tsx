import { usePromptStore } from '../store/usePromptStore'
import type { Site } from '../types/models'

interface SiteEditorProps {
  site: Site | null
  onMetaChange: (patch: Partial<Pick<Site, 'name' | 'domain' | 'sphere'>>) => void
  onPlaceholderChange: (keyId: string, value: string) => void
}

export function SiteEditor({ site, onMetaChange, onPlaceholderChange }: SiteEditorProps) {
  const { keys } = usePromptStore()

  if (!site) {
    return (
      <div className="site-editor-panel empty">
        <p className="text-muted">Выберите сайт слева или создайте новый.</p>
      </div>
    )
  }

  return (
    <div className="site-editor-panel">
      <div className="section-header">
        <div className="section-header__content">
          <p className="text-label">Сайт</p>
          <h3>{site.name}</h3>
        </div>
        <div className="section-header__actions" />
      </div>

      <label className="field-control">
        <span className="field-label">Название</span>
        <input
          type="text"
          value={site.name}
          onChange={(event) => onMetaChange({ name: event.currentTarget.value })}
          className="field-input"
        />
      </label>

      {keys.map((key) => (
        <label key={key.id} className="field-control">
          <span className="field-label">{key.label || `Метка (${key.id})`}</span>
          <input
            type="text"
            value={site.placeholders?.[key.id] || ''}
            onChange={(event) => onPlaceholderChange(key.id, event.currentTarget.value)}
            className="field-input"
            placeholder="Введите значение"
          />
        </label>
      ))}
    </div>
  )
}
