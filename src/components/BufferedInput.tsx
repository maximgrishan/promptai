import { ActionIcon, CopyButton, PasswordInput, TextInput, Textarea } from '@mantine/core'
import type { PasswordInputProps, TextInputProps, TextareaProps } from '@mantine/core'
import { IconRefresh, IconEye, IconEyeOff, IconCopy, IconCheck } from '@tabler/icons-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { generatePassword } from '../lib/passwordGenerator'

type BufferedTextInputProps = Omit<TextInputProps, 'value' | 'onChange'> & {
  value: string
  onCommit: (v: string) => void
}

export function BufferedTextInput({
  value,
  onCommit,
  onBlur,
  onKeyDown,
  ...rest
}: BufferedTextInputProps) {
  const [local, setLocal] = useState(value)
  useEffect(() => {
    setLocal(value)
  }, [value])

  return (
    <TextInput
      {...rest}
      value={local}
      onChange={(e) => setLocal(e.currentTarget.value)}
      onBlur={(e) => {
        if (local !== value) onCommit(local)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && local !== value) {
          onCommit(local)
        }
        onKeyDown?.(e)
      }}
    />
  )
}

type BufferedTextareaProps = Omit<TextareaProps, 'value' | 'onChange'> & {
  value: string
  onCommit: (v: string) => void
}

export function BufferedTextarea({
  value,
  onCommit,
  onBlur,
  ...rest
}: BufferedTextareaProps) {
  const [local, setLocal] = useState(value)
  useEffect(() => {
    setLocal(value)
  }, [value])

  return (
    <Textarea
      {...rest}
      value={local}
      onChange={(e) => setLocal(e.currentTarget.value)}
      onBlur={(e) => {
        if (local !== value) onCommit(local)
        onBlur?.(e)
      }}
    />
  )
}

type BufferedGeneratedInputProps = Omit<TextInputProps, 'value' | 'onChange'> & {
  value: string
  onCommit: (v: string) => void
  onGenerate: () => string | null
  generateLabel?: string
}

export function BufferedGeneratedInput({
  value,
  onCommit,
  onGenerate,
  generateLabel = 'Generate',
  onBlur,
  onKeyDown,
  ...rest
}: BufferedGeneratedInputProps) {
  const [local, setLocal] = useState(value)
  useEffect(() => {
    setLocal(value)
  }, [value])

  return (
    <TextInput
      {...rest}
      value={local}
      onChange={(e) => setLocal(e.currentTarget.value)}
      onBlur={(e) => {
        if (local !== value) onCommit(local)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && local !== value) {
          onCommit(local)
        }
        onKeyDown?.(e)
      }}
      styles={{
        input: {
          backgroundColor: 'var(--bg-input)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
          '--input-section-size': '72px',
        } as CSSProperties,
        section: { background: 'transparent' },
      }}
      rightSection={
        <div style={{ display: 'flex', gap: 0, alignItems: 'center', paddingRight: 18 }}>
          <CopyButton value={local} timeout={1200}>
            {({ copied, copy }) => (
              <ActionIcon
                variant="subtle"
                size="sm"
                title={copied ? 'Copied' : 'Copy'}
                disabled={!local}
                onClick={copy}
              >
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              </ActionIcon>
            )}
          </CopyButton>
          <ActionIcon
            variant="subtle"
            size="sm"
            title={generateLabel}
            onClick={() => {
              const next = onGenerate()
              if (next == null) return
              setLocal(next)
              onCommit(next)
            }}
          >
            <IconRefresh size={14} />
          </ActionIcon>
        </div>
      }
    />
  )
}

type BufferedLoginInputProps = Omit<TextInputProps, 'value' | 'onChange' | 'maxLength'> & {
  value: string
  onCommit: (v: string) => void
  onGenerate: () => string | null
  maxLength?: number
}

export function BufferedLoginInput({
  value,
  onCommit,
  onGenerate,
  maxLength,
  onBlur,
  onKeyDown,
  ...rest
}: BufferedLoginInputProps) {
  const [local, setLocal] = useState(value)
  useEffect(() => {
    setLocal(value)
  }, [value])

  const over = maxLength != null && local.length > maxLength
  const count = maxLength != null ? `${local.length} / ${maxLength}` : `${local.length}`

  return (
    <TextInput
      {...rest}
      value={local}
      maxLength={maxLength}
      description={count}
      error={over ? `Over max (${maxLength})` : undefined}
      onChange={(e) => setLocal(e.currentTarget.value)}
      onBlur={(e) => {
        if (local !== value) onCommit(local)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && local !== value) {
          onCommit(local)
        }
        onKeyDown?.(e)
      }}
      styles={{
        input: {
          backgroundColor: 'var(--bg-input)',
          borderColor: over ? 'var(--danger)' : 'var(--border-subtle)',
          color: 'var(--text-primary)',
          '--input-section-size': '72px',
        } as CSSProperties,
        section: { background: 'transparent' },
        description: {
          color: over ? 'var(--danger)' : 'var(--text-muted)',
          fontSize: 12,
        },
      }}
      rightSection={
        <div style={{ display: 'flex', gap: 0, alignItems: 'center', paddingRight: 18 }}>
          <CopyButton value={local} timeout={1200}>
            {({ copied, copy }) => (
              <ActionIcon
                variant="subtle"
                size="sm"
                title={copied ? 'Copied' : 'Copy'}
                disabled={!local}
                onClick={copy}
              >
                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              </ActionIcon>
            )}
          </CopyButton>
          <ActionIcon
            variant="subtle"
            size="sm"
            title="Generate login"
            onClick={() => {
              const next = onGenerate()
              if (next == null) return
              setLocal(next)
              onCommit(next)
            }}
          >
            <IconRefresh size={14} />
          </ActionIcon>
        </div>
      }
    />
  )
}

type BufferedPasswordInputProps = Omit<PasswordInputProps, 'value' | 'onChange'> & {
  value: string
  onCommit: (v: string) => void
  onGeneratePassword?: (password: string) => void
  passwordGeneratorSettings?: {
    length: number
    useUppercase: boolean
    useLowercase: boolean
    useNumbers: boolean
    useSymbols: boolean
    requireExclamation: boolean
  }
}

export function BufferedPasswordInput({
  value,
  onCommit,
  onBlur,
  onKeyDown,
  onGeneratePassword,
  passwordGeneratorSettings,
  ...rest
}: BufferedPasswordInputProps) {
  const [local, setLocal] = useState(value)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    setLocal(value)
  }, [value])

  const handleGeneratePassword = () => {
    if (!passwordGeneratorSettings) return
    const newPassword = generatePassword(passwordGeneratorSettings)
    setLocal(newPassword)
    onCommit(newPassword)
    onGeneratePassword?.(newPassword)
  }

  return (
    <PasswordInput
      {...rest}
      value={local}
      onChange={(e) => setLocal(e.currentTarget.value)}
      onBlur={(e) => {
        if (local !== value) onCommit(local)
        onBlur?.(e)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && local !== value) {
          onCommit(local)
        }
        onKeyDown?.(e)
      }}
      visible={visible}
      onVisibilityChange={setVisible}
      rightSection={
        passwordGeneratorSettings ? (
          <div style={{ display: 'flex', gap: 0, alignItems: 'center', paddingRight: 18 }}>
            <ActionIcon
              variant="subtle"
              size="sm"
              onClick={() => setVisible(!visible)}
              title={visible ? 'Hide password' : 'Show password'}
            >
              {visible ? <IconEyeOff size={14} /> : <IconEye size={14} />}
            </ActionIcon>
            <ActionIcon
              variant="subtle"
              size="sm"
              onClick={handleGeneratePassword}
              title="Generate password"
            >
              <IconRefresh size={14} />
            </ActionIcon>
          </div>
        ) : undefined
      }
      styles={{
        input: {
          backgroundColor: 'var(--bg-input)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
          '--input-section-size': '72px',
        } as CSSProperties,
      }}
    />
  )
}

type MaskedInputProps = Omit<TextInputProps, 'value' | 'onChange'> & {
  value: string
  mask?: string
  onCommit: (v: string) => void
}

export function MaskedInput({
  value,
  mask: maskProp,
  onCommit,
  onBlur,
  onKeyDown,
  onFocus,
  onPaste,
  ...rest
}: MaskedInputProps) {
  const [local, setLocal] = useState(value)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pendingCaret = useRef<number | null>(null)
  const lockedMaskRef = useRef<string | undefined>(
    maskProp ?? (value.includes('*') ? value : undefined),
  )

  useEffect(() => {
    setLocal(value)
    if (maskProp) {
      lockedMaskRef.current = maskProp
    } else if (!lockedMaskRef.current && value.includes('*')) {
      lockedMaskRef.current = value
    }
  }, [value, maskProp])

  useEffect(() => {
    if (pendingCaret.current !== null && inputRef.current) {
      const p = pendingCaret.current
      inputRef.current.setSelectionRange(p, p)
      pendingCaret.current = null
    }
  })

  const mask = lockedMaskRef.current
  const isMasked = !!mask

  const firstSlot = (from: number) => {
    if (!mask) return -1
    for (let i = from; i < mask.length; i++) if (mask[i] === '*') return i
    return -1
  }

  const lastFilledSlot = (upto: number) => {
    if (!mask) return -1
    for (let i = upto - 1; i >= 0; i--) {
      if (mask[i] === '*' && local[i] !== '*') return i
    }
    return -1
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented) return
    if (!isMasked || !mask) return

    const pos = e.currentTarget.selectionStart ?? 0

    if (e.key === 'Backspace') {
      e.preventDefault()
      const slot = lastFilledSlot(pos)
      if (slot === -1) return
      const next = local.slice(0, slot) + '*' + local.slice(slot + 1)
      setLocal(next)
      pendingCaret.current = slot
      return
    }

    if (e.key === 'Delete') {
      e.preventDefault()
      if (mask[pos] === '*' && local[pos] !== '*') {
        const next = local.slice(0, pos) + '*' + local.slice(pos + 1)
        setLocal(next)
        pendingCaret.current = pos
      }
      return
    }

    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault()
      const slot = firstSlot(pos)
      if (slot === -1) return
      const next = local.slice(0, slot) + e.key + local.slice(slot + 1)
      setLocal(next)
      const after = firstSlot(slot + 1)
      pendingCaret.current = after === -1 ? slot + 1 : after
      return
    }

    const allowed = [
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'Tab',
      'Enter',
      'Escape',
    ]
    if (allowed.includes(e.key)) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key.length === 1) e.preventDefault()
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(e)
    if (e.defaultPrevented) return
    if (!isMasked || !mask) return
    e.preventDefault()
    const digits = e.clipboardData.getData('text').replace(/\D/g, '')
    if (!digits) return
    const pos = inputRef.current?.selectionStart ?? 0
    let cursor = pos
    let next = local
    for (const d of digits) {
      const slot = (() => {
        for (let i = cursor; i < mask.length; i++) if (mask[i] === '*') return i
        return -1
      })()
      if (slot === -1) break
      next = next.slice(0, slot) + d + next.slice(slot + 1)
      cursor = slot + 1
    }
    setLocal(next)
    pendingCaret.current = cursor
  }

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    onFocus?.(e)
    if (!isMasked || !mask) return
    const slot = firstSlot(0)
    if (slot !== -1) {
      pendingCaret.current = slot
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isMasked) {
      return
    }
    setLocal(e.currentTarget.value)
  }

  return (
    <TextInput
      {...rest}
      ref={inputRef}
      value={local}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onFocus={handleFocus}
      onBlur={(e) => {
        if (local !== value) onCommit(local)
        onBlur?.(e)
      }}
      maxLength={mask ? mask.length : undefined}
      styles={
        isMasked
          ? { input: { fontFamily: 'monospace', letterSpacing: '0.02em' } }
          : undefined
      }
    />
  )
}
