import { PromptEditor } from '../components/PromptEditor'
import { usePromptStore } from '../store/usePromptStore'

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

  return (
    <div className="scroll-area">
      <div className="prompts-page-content">
        <PromptEditor
          prompt={selectedPrompt}
          keys={keys}
          onChange={updatePrompt}
          onDuplicate={duplicatePrompt}
          onDelete={deletePrompt}
        />
      </div>
    </div>
  )
}
