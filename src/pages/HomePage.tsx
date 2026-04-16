import { useMemo } from 'react'

import { SitePromptPreviewList } from '../components/SitePromptPreviewList'
import { usePromptStore } from '../store/usePromptStore'

export function HomePage() {
  const { sites, selectedSiteId, keys, prompts } = usePromptStore()

  const selectedSite = useMemo(
    () => sites.find((site) => site.id === selectedSiteId) ?? null,
    [sites, selectedSiteId],
  )

  return (
    <div className="scroll-area">
      <div className="home-page-content">
        <SitePromptPreviewList site={selectedSite} prompts={prompts} keys={keys} />
      </div>
    </div>
  )
}
