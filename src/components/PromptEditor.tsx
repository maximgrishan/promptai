import { useEffect, useMemo, useState } from 'react'
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { RichTextEditor } from '@mantine/tiptap'
import {
  ActionIcon,
  Button,
  Group,
  Menu,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { IconPlus, IconTag, IconTrash } from '@tabler/icons-react'
import type { Placeholder as Ph, Prompt, SiteType } from '../types/domain'

interface Props {
  prompt: Prompt
  siteTypes: SiteType[]
  globalPlaceholders: Ph[]
  onUpdate: (patch: Partial<Prompt>) => Promise<void> | void
  onDelete: () => void
}

export function PromptEditor({
  prompt,
  siteTypes,
  globalPlaceholders,
  onUpdate,
  onDelete,
}: Props) {
  const [title, setTitle] = useState(prompt.title)
  const [content, setContent] = useState(prompt.content)

  useEffect(() => {
    setTitle(prompt.title)
    setContent(prompt.content)
  }, [prompt.id, prompt.title, prompt.content])

  const editor = useEditor(
    {
      extensions: [
        StarterKit,
        Link.configure({ openOnClick: false }),
        Placeholder.configure({ placeholder: 'Write your prompt…' }),
      ],
      content: prompt.content,
      onUpdate: ({ editor }) => {
        const html = editor.getHTML()
        setContent(html)
      },
    },
    [prompt.id],
  )

  const allPlaceholders = useMemo(() => {
    const fromGlobal = globalPlaceholders.map((p) => ({
      name: p.name,
      description: p.description,
      source: 'global' as const,
    }))
    const fromCustom = prompt.customPlaceholders.map((p) => ({
      name: p.name,
      description: p.description ?? '',
      source: 'custom' as const,
    }))
    return [...fromGlobal, ...fromCustom]
  }, [globalPlaceholders, prompt.customPlaceholders])

  const insertPlaceholder = (name: string) => {
    if (!editor) return
    editor.chain().focus().insertContent(`**${name}**`).run()
  }

  const handleSave = async () => {
    await onUpdate({ title, content })
  }

  const addCustom = async () => {
    const name = prompt0('Placeholder name (e.g. CUSTOM_KEY)')
    if (!name) return
    await onUpdate({
      customPlaceholders: [...prompt.customPlaceholders, { name }],
    })
  }

  const removeCustom = async (name: string) => {
    await onUpdate({
      customPlaceholders: prompt.customPlaceholders.filter((p) => p.name !== name),
    })
  }

  return (
    <Stack style={{ height: '100%' }}>
      <Group>
        <TextInput
          value={title}
          onChange={(e) => setTitle(e.currentTarget.value)}
          placeholder="Prompt title"
          style={{ flex: 1 }}
          size="md"
        />
        <Select
          placeholder="Site type"
          data={[
            { value: '', label: 'Global (all)' },
            ...siteTypes.map((s) => ({ value: s.id, label: s.name })),
          ]}
          value={prompt.siteTypeId ?? ''}
          onChange={(v) => void onUpdate({ siteTypeId: v || null })}
          w={200}
        />
        <Button onClick={handleSave}>Save</Button>
        <ActionIcon color="red" variant="light" onClick={onDelete}>
          <IconTrash size={16} />
        </ActionIcon>
      </Group>

      <Group>
        <Menu position="bottom-start" width={280}>
          <Menu.Target>
            <Button leftSection={<IconTag size={14} />} variant="light" size="xs">
              Insert placeholder
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>Project (global)</Menu.Label>
            {allPlaceholders.filter((p) => p.source === 'global').length === 0 && (
              <Menu.Item disabled>No global placeholders yet</Menu.Item>
            )}
            {allPlaceholders
              .filter((p) => p.source === 'global')
              .map((p) => (
                <Menu.Item key={`g-${p.name}`} onClick={() => insertPlaceholder(p.name)}>
                  <Text size="sm" fw={500}>
                    {p.name}
                  </Text>
                  {p.description && (
                    <Text size="xs" c="dimmed">
                      {p.description}
                    </Text>
                  )}
                </Menu.Item>
              ))}
            <Menu.Divider />
            <Menu.Label>Prompt-only</Menu.Label>
            {prompt.customPlaceholders.length === 0 && (
              <Menu.Item disabled>No custom placeholders</Menu.Item>
            )}
            {prompt.customPlaceholders.map((p) => (
              <Menu.Item key={`c-${p.name}`} onClick={() => insertPlaceholder(p.name)}>
                <Group justify="space-between">
                  <Text size="sm">{p.name}</Text>
                  <ActionIcon
                    size="xs"
                    variant="subtle"
                    color="red"
                    onClick={(e) => {
                      e.stopPropagation()
                      void removeCustom(p.name)
                    }}
                  >
                    <IconTrash size={12} />
                  </ActionIcon>
                </Group>
              </Menu.Item>
            ))}
            <Menu.Divider />
            <Menu.Item leftSection={<IconPlus size={14} />} onClick={addCustom}>
              Add custom placeholder
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
        <Tooltip label="Placeholder syntax: **NAME**">
          <Text size="xs" c="dimmed">
            Use <code>**NAME**</code> tokens to be filled per project.
          </Text>
        </Tooltip>
      </Group>

      <RichTextEditor
        editor={editor}
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <RichTextEditor.Toolbar sticky stickyOffset={0}>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Bold />
            <RichTextEditor.Italic />
            <RichTextEditor.Strikethrough />
            <RichTextEditor.Code />
          </RichTextEditor.ControlsGroup>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.H1 />
            <RichTextEditor.H2 />
            <RichTextEditor.H3 />
          </RichTextEditor.ControlsGroup>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.BulletList />
            <RichTextEditor.OrderedList />
            <RichTextEditor.Blockquote />
            <RichTextEditor.CodeBlock />
          </RichTextEditor.ControlsGroup>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Link />
            <RichTextEditor.Unlink />
          </RichTextEditor.ControlsGroup>
        </RichTextEditor.Toolbar>
        <RichTextEditor.Content style={{ flex: 1, minHeight: 0, overflow: 'auto', height: '100%' }} />
      </RichTextEditor>
    </Stack>
  )
}

// safe prompt that handles cancel
function prompt0(msg: string): string | null {
  const v = window.prompt(msg)
  return v ? v.trim() : null
}
