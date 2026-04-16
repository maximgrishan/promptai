import { IconDownload, IconUpload } from '@tabler/icons-react'
import { useRef } from 'react'

interface AppToolbarProps {
  onImport: (file: File) => Promise<void> | void
  onExport: () => void
}

export function AppToolbar({ onImport, onExport }: AppToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleSelectFile = () => fileInputRef.current?.click()

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      void onImport(file)
      event.target.value = ''
    }
  }

  return (
    <div className="app-toolbar">
      <input
        type="file"
        ref={fileInputRef}
        accept="application/json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <button type="button" className="btn btn-outline" onClick={handleSelectFile}>
        <IconUpload size={16} />
        Импорт JSON
      </button>
      <button type="button" className="btn btn-outline" onClick={onExport}>
        <IconDownload size={16} />
        Экспорт JSON
      </button>
    </div>
  )
}
