import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ActionIcon, Button, Group, Select, Stack, Text } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useAppStore } from '../store/useAppStore'
import layout from '../components/PageLayout.module.css'
import { PromptEditor } from '../components/PromptEditor'

export function PromptsPage() {
  const navigate = useNavigate()
  const { promptId } = useParams()
  const prompts = useAppStore((s) => s.prompts)
  const siteTypes = useAppStore((s) => s.siteTypes)
  const placeholders = useAppStore((s) => s.placeholders)
  const addPrompt = useAppStore((s) => s.addPrompt)
  const updatePrompt = useAppStore((s) => s.updatePrompt)
  const removePrompt = useAppStore((s) => s.removePrompt)

  const [filterSiteType, setFilterSiteType] = useState<string | null>(null)

  const filteredPrompts = useMemo(() => {
    if (!filterSiteType) return prompts
    if (filterSiteType === '__global__') return prompts.filter((p) => !p.siteTypeId)
    return prompts.filter((p) => p.siteTypeId === filterSiteType)
  }, [prompts, filterSiteType])

  const selected = prompts.find((p) => p.id === promptId) ?? null
  const globalPlaceholders = useMemo(
    () => placeholders.filter((p) => p.scope === 'project'),
    [placeholders],
  )

  const handleAdd = async () => {
    const created = await addPrompt({
      siteTypeId: filterSiteType && filterSiteType !== '__global__' ? filterSiteType : null,
      title: 'Untitled prompt',
      content: '',
      customPlaceholders: [],
    })
    navigate(`/prompts/${created.id}`)
  }

  return (
    <>
      <div className={layout.pageHeader}>
        <div>
          <h2 className={layout.pageTitle}>Prompts</h2>
          <div className={layout.pageSubtitle}>
            Reusable AI prompts with placeholder substitution.
          </div>
        </div>
      </div>

      <div className={layout.split}>
        <div className={layout.panel}>
          <div className={layout.panelHeader}>
            <span className={layout.panelTitle}>Prompts</span>
            <ActionIcon onClick={handleAdd} variant="light">
              <IconPlus size={16} />
            </ActionIcon>
          </div>
          <Select
            placeholder="All site types"
            data={[
              { value: '__global__', label: 'Global only' },
              ...siteTypes.map((s) => ({ value: s.id, label: s.name })),
            ]}
            clearable
            value={filterSiteType}
            onChange={setFilterSiteType}
            mb="sm"
            size="xs"
          />
          <div className={layout.panelScroll}>
            <Stack gap={4}>
              {filteredPrompts.length === 0 && (
                <Text c="dimmed" size="sm" px="xs">
                  No prompts yet.
                </Text>
              )}
              {filteredPrompts.map((p) => {
                const st = siteTypes.find((s) => s.id === p.siteTypeId)
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`${layout.itemRow} ${
                      selected?.id === p.id ? layout.itemRowActive : ''
                    }`}
                    onClick={() => navigate(`/prompts/${p.id}`)}
                  >
                    <div className={layout.itemMain}>
                      <div className={layout.itemTitle}>{p.title || 'Untitled'}</div>
                      <div className={layout.itemMeta}>{st?.name ?? 'Global'}</div>
                    </div>
                  </button>
                )
              })}
            </Stack>
          </div>
        </div>

        <div className={layout.panel}>
          {selected ? (
            <PromptEditor
              key={selected.id}
              prompt={selected}
              siteTypes={siteTypes}
              globalPlaceholders={globalPlaceholders}
              onUpdate={(patch) => updatePrompt(selected.id, patch)}
              onDelete={async () => {
                if (confirm(`Delete prompt "${selected.title}"?`)) {
                  await removePrompt(selected.id)
                  navigate('/prompts')
                }
              }}
            />
          ) : (
            <div className={layout.emptyState}>
              <Stack align="center" gap="xs">
                <Text>Select a prompt to edit, or create a new one.</Text>
                <Button leftSection={<IconPlus size={16} />} onClick={handleAdd}>
                  New prompt
                </Button>
              </Stack>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

void Group
