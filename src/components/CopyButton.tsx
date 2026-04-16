import { IconCheck, IconCopy } from '@tabler/icons-react'
import { useState } from 'react'

interface CopyButtonProps {
  text: string
  disabled?: boolean
}

export function CopyButton({ text, disabled }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    if (!text || disabled) return

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.focus()
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.warn('Не удалось скопировать текст', error)
    }
  }

  return (
    <button type="button" className={`copy-button ${copied ? 'copied' : ''}`} onClick={handleCopy} disabled={disabled}>
      {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
      <span>{copied ? 'Скопировано' : 'Скопировать'}</span>
    </button>
  )
}
