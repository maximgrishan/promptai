interface AppToolbarProps {
  onImport: (file: File) => Promise<void> | void
  onExport: () => void
}

export function AppToolbar({ onImport, onExport }: AppToolbarProps) {
  return (
    <div className="app-toolbar">
    </div>
  )
}
