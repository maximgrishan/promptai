import { IconCopyPlus, IconTrash } from '@tabler/icons-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'

import { GeneratorEngine } from '../modules/GeneratorEngine'
import type { PromptTemplate, TemplateKey } from '../types/models'

interface PromptEditorProps {
  prompt: PromptTemplate | null
  keys: TemplateKey[]
  onChange: (id: string, patch: Partial<PromptTemplate>) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

function buildEditorFragment(raw: string) {
  const fragment = document.createDocumentFragment()
  const regex = /\*\*(.+?)\*\*/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(raw)) !== null) {
    appendTextWithLineBreaks(fragment, raw.slice(lastIndex, match.index))
    fragment.appendChild(createPlaceholderChip(match[1]))
    lastIndex = match.index + match[0].length
  }

  appendTextWithLineBreaks(fragment, raw.slice(lastIndex))
  return fragment
}

function appendTextWithLineBreaks(target: DocumentFragment, text: string) {
  if (text.length === 0) return
  const parts = text.split('\n')
  parts.forEach((part, index) => {
    if (part.length > 0) {
      target.appendChild(document.createTextNode(part))
    }
    if (index < parts.length - 1) {
      target.appendChild(document.createElement('br'))
    }
  })
}

function createPlaceholderChip(label: string) {
  const placeholder = document.createElement('span')
  placeholder.className = 'placeholder-chip'
  placeholder.contentEditable = 'false'
  placeholder.textContent = label
  return placeholder
}

function serializeEditorContents(root: HTMLElement): string {
  let result = ''

  root.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      // Заменяем неразрывные пробелы (0xA0) на обычные пробелы,
      // чтобы при копировании не было скрытых символов
      result += text.replace(/\u00A0/g, ' ')
      return
    }

    if (node instanceof HTMLBRElement) {
      result += '\n'
      return
    }

    if (node instanceof HTMLElement && node.classList.contains('placeholder-chip')) {
      result += `**${node.textContent ?? ''}**`
      return
    }

    if (node instanceof HTMLElement) {
      const serialized = serializeEditorContents(node)

      if (['DIV', 'P', 'LI'].includes(node.tagName)) {
        // для блочных элементов добавляем содержимое (если есть)
        // и гарантируем ровно один дополнительный перенос строки,
        // не создавая двойных пустых строк, когда дочерний текст уже
        // заканчивается на \n
        if (serialized.length > 0) {
          result += serialized
          if (!serialized.endsWith('\n')) {
            result += '\n'
          }
        } else {
          // пустой блочный элемент — это одна пустая строка
          result += '\n'
        }
      } else {
        if (serialized.length > 0) {
          result += serialized
        }
      }
    }
  })

  return result
}

export function PromptEditor({ prompt, keys, onChange, onDuplicate, onDelete }: PromptEditorProps) {
  const placeholders = useMemo(() => {
    if (!prompt) return []
    return GeneratorEngine.extractPlaceholders(prompt.content)
  }, [prompt])

  const editorRef = useRef<HTMLDivElement | null>(null);
  const notesRef = useRef<HTMLTextAreaElement | null>(null);
  const [slashQuery, setSlashQuery] = useState<string | null>(null)
  const slashRangeRef = useRef<Range | null>(null)
  const slashTextNodeRef = useRef<Text | null>(null)
  const isComposingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0)

  useEffect(() => {
    if (!prompt || !editorRef.current) return

    const fragment = buildEditorFragment(prompt.content)
    editorRef.current.innerHTML = ''
    editorRef.current.appendChild(fragment)
  }, [prompt?.id])

  useEffect(() => {
    if (!notesRef.current) return
    const el = notesRef.current
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [prompt?.id, prompt?.notes])

  const matchingKeys = useMemo(() => {
    if (slashQuery === null) return []
    return keys
      .filter((key) => {
        if (!slashQuery) return true
        const target = `${key.label} ${key.id}`.toLowerCase()
        return target.includes(slashQuery.toLowerCase())
      })
      .slice(0, 6)
  }, [slashQuery, keys])

  useEffect(() => {
    if (matchingKeys.length === 0) {
      setActiveSuggestionIndex(0)
      return
    }
    setActiveSuggestionIndex((prev) => Math.min(prev, matchingKeys.length - 1))
  }, [matchingKeys.length])

  const insertPlaceholder = (label: string) => {
    if (!slashRangeRef.current || !editorRef.current || !prompt) return

    if (slashTextNodeRef.current) {
      slashTextNodeRef.current.remove()
      slashTextNodeRef.current = null
    }

    const range = slashRangeRef.current
    range.collapse(true)

    const placeholder = createPlaceholderChip(label)
    range.insertNode(placeholder)

    const trailingSpace = document.createTextNode(' ')
    placeholder.after(trailingSpace)

    const newRange = document.createRange()
    newRange.setStartAfter(trailingSpace)
    newRange.collapse(true)

    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(newRange)

    setSlashQuery(null)
    setActiveSuggestionIndex(0)
    slashRangeRef.current = null

    const rawContent = serializeEditorContents(editorRef.current)
    onChange(prompt.id, { content: rawContent })
  }

  const selectActiveSuggestion = () => {
    const active = matchingKeys[activeSuggestionIndex]
    if (!active) return
    insertPlaceholder(active.label || active.id)
  }

  const handleEditorKeyDown = (e: React.KeyboardEvent) => {
    if (slashQuery !== null && matchingKeys.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveSuggestionIndex((prev) => (prev + 1) % matchingKeys.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveSuggestionIndex((prev) => (prev - 1 + matchingKeys.length) % matchingKeys.length)
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        selectActiveSuggestion()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setSlashQuery(null)
        setActiveSuggestionIndex(0)
        return
      }
    }

    if (e.key === '/' && !isComposingRef.current) {
      e.preventDefault()

      const selection = window.getSelection()
      if (!selection || selection.rangeCount === 0) return

      const range = selection.getRangeAt(0)

      // Insert single slash
      range.deleteContents()
      const textNode = document.createTextNode('/')
      range.insertNode(textNode)
      slashTextNodeRef.current = textNode

      // Store position for suggestions
      const newRange = document.createRange()
      newRange.setStartAfter(textNode)
      newRange.collapse(true)

      slashRangeRef.current = newRange
      setSlashQuery('')
      setActiveSuggestionIndex(0)

      // Update selection
      selection.removeAllRanges()
      selection.addRange(newRange)
    }
  };

  const handleEditorInput = useMemo(() => {
    let lastContent = '';

    return () => {
      if (!prompt || !editorRef.current || isComposingRef.current) return;
      
      const currentContent = editorRef.current.innerHTML;
      if (currentContent === lastContent) return;
      lastContent = currentContent;
      
      // Hide suggestions if user types after /
      if (slashQuery !== null) {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const textNode = range.startContainer;

          if (textNode.nodeType === Node.TEXT_NODE) {
            const text = textNode.textContent || ''
            const slashPos = text.lastIndexOf('/', range.startOffset - 1)

            if (slashPos === -1) {
              setSlashQuery(null)
              slashTextNodeRef.current = null
              setActiveSuggestionIndex(0)
            } else {
              setSlashQuery(text.slice(slashPos + 1, range.startOffset))
            }
          } else {
            setSlashQuery(null)
            slashTextNodeRef.current = null
            setActiveSuggestionIndex(0)
          }
        }
      }

      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
      
      debounceTimerRef.current = window.setTimeout(() => {
        const rawContent = serializeEditorContents(editorRef.current!)
        onChange(prompt.id, { content: rawContent });
      }, 50);
    };
  }, [prompt?.id, onChange, slashQuery]);

  const handleComposition = (e: React.CompositionEvent) => {
    isComposingRef.current = e.type === 'compositionstart'
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  if (!prompt) {
    return (
      <div className="panel empty-state">
        <p className="text-muted">Выберите промпт слева или создайте новый.</p>
      </div>
    )
  }

  return (
    <div className="prompt-editor-card">
      <div className="section-header">
        <div className="section-header__content">
          <p className="text-label">Редактор</p>
          <h3>{prompt.title || 'Без названия'}</h3>
        </div>
        <div className="section-header__actions">
          <button
            type="button"
            className="icon-button primary"
            onClick={() => onDuplicate(prompt.id)}
            aria-label="Дублировать"
          >
            <IconCopyPlus size={18} />
          </button>
          <button
            type="button"
            className="icon-button danger"
            onClick={() => onDelete(prompt.id)}
            aria-label="Удалить"
          >
            <IconTrash size={18} />
          </button>
        </div>
      </div>

      <div className="editor-form-grid">
        <label className="field-control">
          <span className="field-label">Название</span>
          <input
            type="text"
            value={prompt.title}
            placeholder="Например, Создать лендинг"
            onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(prompt.id, { title: event.target.value })}
            className="field-input"
          />
        </label>

        <label className="field-control">
          <span className="field-label">Категория</span>
          <select
            value={prompt.category || 'All'}
            onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(prompt.id, { category: event.target.value })}
            className="field-input"
          >
            <option value="All">All</option>
            <option value="webcopy">webcopy - 35$</option>
            <option value="ecommerce">ecommerce - 35$</option>
            <option value="wordpress-ecommerce">wordpress-ecommerce - 50$</option>
            <option value="wordpress-copy">wordpress-copy - 50$</option>
            <option value="integration">integration - 30$</option>
            <option value="wordpress lms">wordpress lms - 75$</option>
          </select>
        </label>
      </div>

      <div className="prompt-editor-section">
        <p className="section-title">Содержимое промпта</p>
        <div className="prompt-editor-wrapper">
          <div
            ref={editorRef}
            contentEditable
            className="prompt-editor"
            onInput={handleEditorInput}
            onKeyDown={handleEditorKeyDown}
            onCompositionStart={handleComposition}
            onCompositionEnd={handleComposition}
          />
        </div>
        {slashQuery !== null && matchingKeys.length > 0 && (
          <div className="slash-suggestions">
            {matchingKeys.map((key, index) => (
              <button
                key={key.id}
                type="button"
                className={`slash-suggestion-item ${index === activeSuggestionIndex ? 'active' : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveSuggestionIndex(index)}
                onClick={() => insertPlaceholder(key.label || key.id)}
              >
                <span className="suggestion-label">{key.label || 'Без названия'}</span>
                <span className="suggestion-code">/{key.id}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="prompt-editor-section">
        <p className="section-title">Заметка к промпту</p>
        <textarea
          ref={notesRef}
          className="field-input textarea prompt-notes-input"
          placeholder="Опциональная заметка к этому промпту..."
          value={prompt.notes ?? ''}
          onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
            onChange(prompt.id, { notes: event.target.value })
          }
        />
      </div>

      {placeholders.length > 0 && (
        <div className="placeholder-badges">
          {placeholders.map((placeholder) => (
            <span key={placeholder} className="chip light">
              {placeholder}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
