import { useEffect, useState } from 'react'

import { PromptEditor } from '../components/PromptEditor'
import { usePromptStore } from '../store/usePromptStore'
import type { PromptTemplate } from '../types/models'

export function PromptsPage() {
  const {
    prompts,
    keys,
    selectedPromptId,
    updatePrompt,
    duplicatePrompt,
    deletePrompt,
  } = usePromptStore()

  const selectedPrompt = prompts.find((prompt) => prompt.id === selectedPromptId) ?? null

  const [draftPrompt, setDraftPrompt] = useState<PromptTemplate | null>(selectedPrompt)
  const [isDirty, setIsDirty] = useState(false)

  useEffect(() => {
    setDraftPrompt(selectedPrompt)
    setIsDirty(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [selectedPromptId, selectedPrompt])

  const handleDraftChange = (id: string, patch: Partial<PromptTemplate>) => {
    setDraftPrompt((current) => {
      if (!current || current.id !== id) return current
      return { ...current, ...patch }
    })
    setIsDirty(true)
  }

  const handleSave = () => {
    if (!draftPrompt) return
    updatePrompt(draftPrompt.id, {
      title: draftPrompt.title,
      category: draftPrompt.category,
      content: draftPrompt.content,
      notes: draftPrompt.notes ?? '',
    })
    setIsDirty(false)
  }

  useEffect(() => {
    const handler = () => {
      handleSave()
    }
    window.addEventListener('save-prompt', handler)
    return () => {
      window.removeEventListener('save-prompt', handler)
    }
  }, [handleSave])

  return (
    <div className="scroll-area">
      <div className="prompts-page-content">
        <div className="prompt-list-header">
          <div className="text-muted">
            {draftPrompt
              ? isDirty
                ? 'Есть несохранённые изменения'
                : 'Промпт сохранён'
              : 'Выберите промпт слева'}
          </div>
        </div>
        <PromptEditor
          prompt={draftPrompt}
          keys={keys}
          onChange={handleDraftChange}
          onDuplicate={duplicatePrompt}
          onDelete={deletePrompt}
        />
      </div>
    </div>
  )
}
