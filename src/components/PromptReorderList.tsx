import { useMemo } from 'react'
import { IconCopyPlus, IconGripVertical, IconPlus, IconTrash } from '@tabler/icons-react'
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import type { DragEndEvent } from '@dnd-kit/core'

import type { PromptTemplate } from '../types/models'

interface PromptReorderListProps {
  prompts: PromptTemplate[]
  selectedId: string | null
  onSelect: (id: string) => void
  onAdd: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onReorder: (sourceId: string, targetId: string) => void
}

interface SortablePromptItemProps {
  prompt: PromptTemplate
  active: boolean
  onSelect: () => void
  onDuplicate: () => void
  onDelete: () => void
}

function SortablePromptItem({ prompt, active, onSelect, onDuplicate, onDelete }: SortablePromptItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: prompt.id })

  const style = {
    transform: transform ? CSS.Transform.toString(transform) : undefined,
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      className={`prompt-card ${active ? 'active' : ''}`}
      style={{ cursor: 'pointer', ...style }}
      onClick={onSelect}
    >
      <div className="prompt-card-body">
        <p className="site-title prompt-title">{prompt.title || 'Без названия'}</p>
        <div className="site-badges prompt-card-tags">
          <span className="chip outline">{prompt.category || 'Без категории'}</span>
        </div>
      </div>
      <div className="prompt-card-actions">
        <button
          type="button"
          className="btn btn-outline btn-compact btn-icon-only"
          aria-label="Дублировать"
          onClick={(event) => {
            event.stopPropagation()
            onDuplicate()
          }}
        >
          <IconCopyPlus size={16} />
        </button>
        <button
          type="button"
          className="btn btn-danger btn-compact btn-icon-only"
          aria-label="Удалить"
          onClick={(event) => {
            event.stopPropagation()
            onDelete()
          }}
        >
          <IconTrash size={16} />
        </button>
        <button
          type="button"
          className="drag-handle btn btn-outline btn-compact btn-icon-only"
          {...attributes}
          {...listeners}
          aria-label="Перетащить"
          onClick={(event) => event.stopPropagation()}
        >
          <IconGripVertical size={16} />
        </button>
      </div>
    </div>
  )
}

export function PromptReorderList({ prompts, selectedId, onSelect, onAdd, onDuplicate, onDelete, onReorder }: PromptReorderListProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 10 } }),
  )

  const items = useMemo(() => prompts.map((prompt) => prompt.id), [prompts])

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    onReorder(String(active.id), String(over.id))
  }

  return (
    <div className="prompt-reorder">
      <div className="section-header">
        <div className="section-header__content">
          <p className="text-label">Промпты</p>
          <h3>Список промптов</h3>
        </div>
        <div className="section-header__actions">
          <button
            type="button"
            className="btn btn-outline btn-compact btn-icon-only"
            onClick={onAdd}
            aria-label="Добавить промпт"
          >
            <IconPlus size={16} aria-hidden="true" />
            <span className="btn-label">Добавить промпт</span>
          </button>
        </div>
      </div>

      {prompts.length === 0 ? (
        <div className="empty-card">
          <p className="text-muted">Создайте хотя бы один промпт, чтобы настроить порядок.</p>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items} strategy={verticalListSortingStrategy}>
            <div className="prompt-card-list">
              {prompts.map((prompt) => (
                <SortablePromptItem
                  key={prompt.id}
                  prompt={prompt}
                  active={selectedId === prompt.id}
                  onSelect={() => onSelect(prompt.id)}
                  onDuplicate={() => onDuplicate(prompt.id)}
                  onDelete={() => onDelete(prompt.id)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}
