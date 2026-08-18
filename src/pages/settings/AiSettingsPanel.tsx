import { useEffect, useState } from 'react'
import { ActionIcon, Button, Divider, Group, Stack, Text, TextInput } from '@mantine/core'
import { IconDeviceFloppy, IconPlus, IconTrash } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { useAppStore } from '../../store/useAppStore'
import type { HuggingFaceModel } from '../../types/domain'
import { DEFAULT_REPLICATE_MODEL } from '../../lib/aiDefaults'
import { genId } from '../../lib/steps'
import layout from '../../components/PageLayout.module.css'

function emptyModel(): HuggingFaceModel {
  return { id: genId(), label: '', model: '', maxTokens: 2048 }
}

export function AiSettingsPanel() {
  const aiConfig = useAppStore((s) => s.aiConfig)
  const updateAiConfig = useAppStore((s) => s.updateAiConfig)
  const [hfKey, setHfKey] = useState(aiConfig.huggingfaceApiKey)
  const [models, setModels] = useState<HuggingFaceModel[]>(
    aiConfig.huggingfaceModels.length ? aiConfig.huggingfaceModels : [emptyModel()],
  )
  const [replicateHint, setReplicateHint] = useState(aiConfig.replicateModelHint)
  const [apiUrl, setApiUrl] = useState(aiConfig.projectApiPublicUrl)

  useEffect(() => {
    setHfKey(aiConfig.huggingfaceApiKey)
    setModels(
      aiConfig.huggingfaceModels.length ? aiConfig.huggingfaceModels : [emptyModel()],
    )
    setReplicateHint(aiConfig.replicateModelHint)
    setApiUrl(aiConfig.projectApiPublicUrl)
  }, [aiConfig])

  const patchModel = (id: string, patch: Partial<HuggingFaceModel>) => {
    setModels((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)))
  }

  const removeModel = (id: string) => {
    setModels((list) => (list.length <= 1 ? list : list.filter((m) => m.id !== id)))
  }

  const handleSave = async () => {
    const parsed: HuggingFaceModel[] = []
    for (const m of models) {
      const model = m.model.trim()
      const maxTokens = Number.parseInt(String(m.maxTokens), 10)
      if (!model) continue
      if (!Number.isFinite(maxTokens) || maxTokens < 1) {
        notifications.show({
          color: 'red',
          message: `Max tokens required for model "${m.label || model}"`,
        })
        return
      }
      parsed.push({
        id: m.id,
        label: m.label.trim() || model,
        model,
        maxTokens,
      })
    }
    if (!parsed.length) {
      notifications.show({ color: 'red', message: 'Add at least one HuggingFace model' })
      return
    }
    try {
      await updateAiConfig({
        huggingfaceApiKey: hfKey.trim(),
        huggingfaceModels: parsed,
        replicateModelHint: replicateHint.trim(),
        projectApiPublicUrl: apiUrl.trim(),
      })
      notifications.show({ color: 'green', message: 'AI settings saved' })
    } catch (e: unknown) {
      notifications.show({
        color: 'red',
        message: e instanceof Error ? e.message : 'Failed to save',
      })
    }
  }

  return (
    <Stack className={layout.settingsContent} gap="lg">
      <div>
        <Text size="sm" fw={600}>
          HuggingFace
        </Text>
        <p className={layout.settingsLead} style={{ marginTop: 4 }}>
          Text generation in Process (project-api). Add models for prompt steps in Process Builder.
        </p>
      </div>
      <TextInput
        label="API key"
        type="password"
        value={hfKey}
        onChange={(e) => setHfKey(e.currentTarget.value)}
      />
      <Stack gap="sm">
        <Group justify="space-between">
          <Text size="sm" fw={600}>
            Models
          </Text>
          <Button
            variant="light"
            leftSection={<IconPlus size={14} />}
            onClick={() => setModels((list) => [...list, emptyModel()])}
          >
            Add model
          </Button>
        </Group>
        {models.map((m, index) => (
          <Stack
            key={m.id}
            gap="xs"
            p="sm"
            style={{
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              background: 'var(--bg-elevated)',
            }}
          >
            <Group justify="space-between" wrap="nowrap">
              <Text size="xs" c="dimmed">
                Model {index + 1}
              </Text>
              <ActionIcon
                variant="subtle"
                color="red"
                size="sm"
                disabled={models.length <= 1}
                aria-label="Remove model"
                onClick={() => removeModel(m.id)}
              >
                <IconTrash size={14} />
              </ActionIcon>
            </Group>
            <TextInput
              label="Display name"
              placeholder="Gemma 31B"
              value={m.label}
              onChange={(e) => patchModel(m.id, { label: e.currentTarget.value })}
            />
            <TextInput
              label="Router model id"
              description="e.g. google/gemma-4-31B-it:together"
              required
              value={m.model}
              onChange={(e) => patchModel(m.id, { model: e.currentTarget.value })}
            />
            <TextInput
              label="Max output tokens"
              inputMode="numeric"
              value={String(m.maxTokens)}
              onChange={(e) =>
                patchModel(m.id, {
                  maxTokens: Number.parseInt(e.currentTarget.value, 10) || 0,
                })
              }
            />
          </Stack>
        ))}
      </Stack>

      <Divider />

      <div>
        <Text size="sm" fw={600}>
          Replicate / Cursor
        </Text>
        <p className={layout.settingsLead} style={{ marginTop: 4 }}>
          Image generation when building the site in Cursor (not used by project-api).
        </p>
      </div>
      <TextInput
        label="Replicate model"
        description="Used in Cursor when building the site (written to bundle.json on prepare). Default if empty:"
        placeholder={DEFAULT_REPLICATE_MODEL}
        value={replicateHint}
        onChange={(e) => setReplicateHint(e.currentTarget.value)}
      />

      <Divider />

      <div>
        <Text size="sm" fw={600}>
          Project API
        </Text>
        <p className={layout.settingsLead} style={{ marginTop: 4 }}>
          Optional public URL for production.
        </p>
      </div>
      <TextInput
        label="Public API URL"
        description="Leave empty in dev — Vite proxies /api to :3001"
        value={apiUrl}
        onChange={(e) => setApiUrl(e.currentTarget.value)}
      />

      <Button leftSection={<IconDeviceFloppy size={16} />} onClick={() => void handleSave()}>
        Save
      </Button>
    </Stack>
  )
}
