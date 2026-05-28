import { ActionIcon, Group, Text, Tooltip } from '@mantine/core'
import { IconPhotoPlus, IconTrash, IconX } from '@tabler/icons-react'
import { useRef } from 'react'
import { notifications } from '@mantine/notifications'
import { parseImageList, serializeImageList } from '../lib/imageAttachments'

const MAX_IMAGES = 6
const MAX_BYTES = 4 * 1024 * 1024

type Props = {
  value: string
  onChange: (raw: string) => void
  disabled?: boolean
}

async function fileToDataUrl(file: File): Promise<string> {
  if (file.size > MAX_BYTES) {
    throw new Error(`Max ${MAX_BYTES / 1024 / 1024} MB per image`)
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function StepImageAttachments({ value, onChange, disabled }: Props) {
  const images = parseImageList(value)
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = (next: string[]) => {
    onChange(next.length ? serializeImageList(next) : '')
  }

  const addFiles = async (files: FileList | File[]) => {
    const room = MAX_IMAGES - images.length
    if (room <= 0) return
    try {
      const urls: string[] = []
      for (const file of Array.from(files).slice(0, room)) {
        if (!file.type.startsWith('image/')) continue
        urls.push(await fileToDataUrl(file))
      }
      if (urls.length) commit([...images, ...urls])
    } catch (e: unknown) {
      notifications.show({
        color: 'red',
        message: e instanceof Error ? e.message : 'Failed to add image',
      })
    }
  }

  return (
    <Group gap={8} align="center" wrap="nowrap" mt={6}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) void addFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <Tooltip label="Add images for AI (optional)">
        <ActionIcon
          variant="light"
          size="lg"
          radius="md"
          disabled={disabled || images.length >= MAX_IMAGES}
          aria-label="Add images"
          onClick={() => inputRef.current?.click()}
        >
          <IconPhotoPlus size={18} />
        </ActionIcon>
      </Tooltip>
      {images.length === 0 ? (
        <Text size="xs" c="dimmed" style={{ flex: 1, minWidth: 0 }}>
          Images optional — used when generating result with AI
        </Text>
      ) : (
        <Group gap={6} wrap="nowrap" style={{ flex: 1, minWidth: 0, overflow: 'auto' }}>
          {images.map((src, i) => (
            <div
              key={`${i}-${src.slice(0, 24)}`}
              style={{
                position: 'relative',
                flexShrink: 0,
                width: 44,
                height: 44,
                borderRadius: 6,
                overflow: 'hidden',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <img
                src={src}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <ActionIcon
                variant="filled"
                color="dark"
                size="xs"
                radius="xl"
                aria-label="Remove"
                disabled={disabled}
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 16,
                  height: 16,
                  minWidth: 16,
                  minHeight: 16,
                }}
                onClick={() => commit(images.filter((_, j) => j !== i))}
              >
                <IconX size={10} />
              </ActionIcon>
            </div>
          ))}
          {images.length < MAX_IMAGES && (
            <ActionIcon
              variant="subtle"
              size="sm"
              disabled={disabled}
              aria-label="Clear all images"
              onClick={() => {
                if (window.confirm('Remove all images?')) commit([])
              }}
            >
              <IconTrash size={14} />
            </ActionIcon>
          )}
        </Group>
      )}
    </Group>
  )
}
