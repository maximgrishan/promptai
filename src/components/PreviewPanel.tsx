import type { PromptTemplate } from '../types/models'
import { CopyButton } from './CopyButton'

interface PreviewPanelProps {
  prompt: PromptTemplate | null
  generatedText: string
  missingPlaceholders: string[]
}

export function PreviewPanel({ prompt, generatedText, missingPlaceholders }: PreviewPanelProps) {
  if (!prompt) {
    return (
      <div className="panel empty-state">
        <p className="text-muted">Выберите промпт, чтобы увидеть превью.</p>
      </div>
    )
  }

  const isReady = missingPlaceholders.length === 0

  return (
    <div className="preview-panel">
      <div className="section-header">
        <div className="section-header__content">
          <p className="text-label">Превью</p>
          <h4>{prompt.title}</h4>
        </div>
        <div className="section-header__actions">
          <CopyButton text={generatedText} disabled={!generatedText} />
        </div>
      </div>

      {!isReady && (
        <div className="alert warning">
          <strong>Заполните плейсхолдеры:</strong> {missingPlaceholders.join(', ')}
        </div>
      )}

      <div className="preview-panel-body">
        {generatedText ? (
          <div className="preview-scroll">
            <pre>{generatedText}</pre>
          </div>
        ) : (
          <p className="text-muted">Начните заполнять поля, чтобы увидеть результат.</p>
        )}
      </div>
    </div>
  )
}
