import { useEffect, useMemo } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'

import './App.scss'
import { AppToolbar } from './components/AppToolbar'
import { StorageService } from './services/storage'
import { usePromptStore } from './store/usePromptStore'
import { useHotkeys } from './hooks/useHotkeys'
import { HomePage } from './pages/HomePage'
import { PromptsPage } from './pages/PromptsPage'
import { SiteList } from './components/SiteList'
import { PromptReorderList } from './components/PromptReorderList'
import { KeyInputs } from './components/KeyInputs'
import { SiteEditor } from './components/SiteEditor'

function App() {
  const {
    prompts,
    keys,
    sites,
    selectedPromptId,
    selectedSiteId,
    status,
    error,
    selectPrompt,
    addPrompt,
    duplicatePrompt,
    deletePrompt,
    reorderPrompts,
    addKey,
    deleteKey,
    updateKeyMeta,
    updateSiteMeta,
    updateSitePlaceholder,
    selectSite,
    addSite,
    duplicateSite,
    deleteSite,
    canUndo,
    canRedo,
    undo,
    redo,
    init,
    importData,
    exportData,
  } = usePromptStore()
  const location = useLocation()
  const isPromptsRoute = location.pathname.startsWith('/prompts')

  useEffect(() => {
    if (status === 'idle') {
      void init()
    }
  }, [init, status])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [location.pathname])

  const selectedSite = useMemo(
    () => sites.find((site) => site.id === selectedSiteId) ?? null,
    [sites, selectedSiteId],
  )

  const hotkeys = useMemo(
    () => [
      { combo: 'mod+z', handler: () => canUndo && undo() },
      { combo: 'mod+shift+z', handler: () => canRedo && redo() },
      { combo: 'mod+y', handler: () => canRedo && redo() },
      { combo: 'mod+n', handler: () => addPrompt() },
    ],
    [canUndo, canRedo, undo, redo, addPrompt],
  )

  useHotkeys(hotkeys)

  const handleImport = async (file: File) => {
    try {
      const payload = await StorageService.importFromFile(file)
      importData(payload)
    } catch (err) {
      console.error('Не удалось импортировать файл', err)
      alert('Не удалось импортировать файл. Проверьте структуру JSON.')
    }
  }

  const handleExport = () => {
    const payload = exportData()
    const json = StorageService.exportSnapshot(payload)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `prompt-manager-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (status === 'loading' || status === 'idle') {
    return (
      <div className="app-loader">
        <div className="app-spinner" />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="app-loader">
        <div className="app-error">
          <h3>Не удалось загрузить данные</h3>
          <p className="text-danger">{error}</p>
        </div>
      </div>
    )
  }

  const navLinks = [
    { label: 'Главная', to: '/' },
    { label: 'Промпты', to: '/prompts' },
  ]

  const handleSavePromptClick = () => {
    window.dispatchEvent(new CustomEvent('save-prompt'))
  }

  return (
    <div className="app-shell-frame">
      <header className="app-header">
        <div className="app-header-row">
          <div className="app-header-left">Prompts Pro</div>
          <div className="app-header-right">
            <AppToolbar onImport={handleImport} onExport={handleExport} />
            {isPromptsRoute && (
              <button
                type="button"
                className="btn btn-outline btn-compact"
                onClick={handleSavePromptClick}
              >
                Сохранить промпт
              </button>
            )}
            <div className="divider-vertical" />
            <div className="nav-links">
              {navLinks.map((link) => {
                const isActive = link.to === '/prompts' ? isPromptsRoute : !isPromptsRoute
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    className={`nav-link btn btn-outline ${isActive ? 'active' : ''}`}
                  >
                    {link.label}
                  </NavLink>
                )
              })}
            </div>
          </div>
        </div>
      </header>

      <div className="app-body">
        <aside className="app-sidebar app-sidebar-left">
          <div className="scroll-area">
            {isPromptsRoute ? (
              <PromptReorderList
                prompts={prompts}
                selectedId={selectedPromptId}
                onSelect={selectPrompt}
                onAdd={addPrompt}
                onDuplicate={duplicatePrompt}
                onDelete={deletePrompt}
                onReorder={reorderPrompts}
              />
            ) : (
              <SiteList
                sites={sites}
                selectedId={selectedSiteId}
                onSelect={selectSite}
                onAdd={addSite}
                onDuplicate={duplicateSite}
                onDelete={deleteSite}
                canDelete
              />
            )}
          </div>
        </aside>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/prompts" element={<PromptsPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </main>

        <aside className="app-sidebar app-sidebar-right">
          <div className="scroll-area">
            {isPromptsRoute ? (
              <KeyInputs keys={keys} onAdd={addKey} onDelete={deleteKey} onMetaChange={updateKeyMeta} />
            ) : (
              <SiteEditor
                site={selectedSite}
                onMetaChange={(patch) => {
                  if (!selectedSite?.id) return
                  updateSiteMeta(selectedSite.id, patch)
                }}
                onPlaceholderChange={(keyId, value) => {
                  if (!selectedSite?.id) return
                  updateSitePlaceholder(selectedSite.id, keyId, value)
                }}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

export default App
