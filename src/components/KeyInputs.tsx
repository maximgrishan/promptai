import { IconPlus, IconTrash } from '@tabler/icons-react'
import type { TemplateKey } from '../types/models'

interface KeyInputsProps {
  keys: TemplateKey[]
  onAdd: () => void
  onDelete: (id: string) => void
  onMetaChange: (id: string, patch: Partial<TemplateKey>) => void
}

export function KeyInputs({ keys, onAdd, onDelete, onMetaChange }: KeyInputsProps) {
  return (
    <div className="key-inputs">
      <button type="button" className="btn btn-outline" onClick={onAdd}>
        <IconPlus size={16} />
        Добавить поле
      </button>

      <div className="key-input-list">
        {keys.map((key) => (
          <div key={key.id} className="key-input-item">
            <label className="field-label">Метка</label>
            <div className="key-input-row">
              <input
                type="text"
                value={key.label}
                onChange={(event) => onMetaChange(key.id, { label: event.currentTarget.value })}
                className="field-input"
                placeholder="Введите метку"
              />
              <button
                type="button"
                className="icon-button danger"
                onClick={() => onDelete(key.id)}
                aria-label="Удалить поле"
              >
                <IconTrash size={16} />
              </button>
            </div>
          </div>
        ))}

        {keys.length === 0 && <p className="text-muted">Добавьте хотя бы одну переменную</p>}
      </div>
    </div>
  )
}
