import { IconCopyPlus, IconPlus, IconTrash } from '@tabler/icons-react'

import type { Site } from '../types/models'

interface SiteListProps {
  sites: Site[]
  selectedId: string | null
  onSelect: (id: string) => void
  onAdd: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  canDelete: boolean
}

export function SiteList({ sites, selectedId, onSelect, onAdd, onDuplicate, onDelete, canDelete }: SiteListProps) {
  return (
    <div className="site-list">
      <div className="section-header">
        <div className="section-header__content">
          <p className="text-label">Сайты</p>
          <h3>Проекты</h3>
        </div>
        <div className="section-header__actions">
          <button
            type="button"
            className="btn btn-outline btn-compact btn-icon-only"
            onClick={onAdd}
            aria-label="Добавить сайт"
          >
            <IconPlus size={16} aria-hidden="true" />
            <span className="btn-label">Добавить</span>
          </button>
        </div>
      </div>

      {sites.length === 0 ? (
        <div className="empty-card">
          <p className="text-muted">Создайте первый сайт для персонализации промптов.</p>
        </div>
      ) : (
        <div className="site-card-list">
          {sites.map((site) => {
            const isActive = site.id === selectedId
            return (
              <div
                key={site.id}
                className={`site-card ${isActive ? 'active' : ''}`}
                onClick={() => onSelect(site.id)}
              >
                <div className="site-card-body">
                  <p className="site-title">{site.name}</p>
                  <div className="site-badges">
                    {site.domain && <span className="chip light">{site.domain}</span>}
                    {site.sphere && <span className="chip outline">{site.sphere}</span>}
                  </div>
                </div>
                <div className="site-card-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-compact btn-icon-only"
                    aria-label="Дублировать сайт"
                    onClick={(event) => {
                      event.stopPropagation()
                      onDuplicate(site.id)
                    }}
                  >
                    <IconCopyPlus size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-compact btn-icon-only"
                    aria-label="Удалить сайт"
                    disabled={!canDelete}
                    onClick={(event) => {
                      event.stopPropagation()
                      if (canDelete) onDelete(site.id)
                    }}
                  >
                    <IconTrash size={16} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
