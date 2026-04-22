import { useMemo, useState } from 'react'

import { SitePromptPreviewList } from '../components/SitePromptPreviewList'
import { usePromptStore } from '../store/usePromptStore'

export function HomePage() {
  const { sites, selectedSiteId, keys, prompts } = usePromptStore()
  const [searchQuery, setSearchQuery] = useState('')

  const selectedSite = useMemo(
    () => sites.find((site) => site.id === selectedSiteId) ?? null,
    [sites, selectedSiteId],
  )

  const filteredPrompts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return prompts
    return prompts.filter((prompt) => {
      const title = (prompt.title || '').toLowerCase()
      const category = (prompt.category || '').toLowerCase()
      const content = (prompt.content || '').toLowerCase()
      return title.includes(query) || category.includes(query) || content.includes(query)
    })
  }, [prompts, searchQuery])

  return (
    <div className="scroll-area">
      <div className="home-page-content">
        <div className="home-search-bar">
          <input
            type="text"
            className="field-input"
            placeholder="Поиск по промптам..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <SitePromptPreviewList site={selectedSite} prompts={filteredPrompts} keys={keys} searchQuery={searchQuery} />
      </div>
    </div>
  )
}
