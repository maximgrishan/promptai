import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Modal } from '@mantine/core'
import {
  IconFolders,
  IconKey,
  IconLayoutKanban,
  IconLogout,
  IconMoon,
  IconRoute,
  IconSettings,
  IconSparkles,
  IconSun,
} from '@tabler/icons-react'
import { useAppStore } from './store/useAppStore'
import { useAppColorScheme } from './AppThemeProvider'
import { useAuth } from './lib/useAuth'
import { supabase } from './lib/supabaseClient'
import shell from './AppShell.module.css'
import { LoginPage } from './pages/LoginPage'
import { UpdatePasswordForm, UpdatePasswordPage } from './pages/UpdatePasswordPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { PromptsPage } from './pages/PromptsPage'
import { ProcessBuilderPage } from './pages/ProcessBuilderPage'
import { ProcessRunnerPage } from './pages/ProcessRunnerPage'
import { SettingsPage } from './pages/SettingsPage'

const navItems = [
  { to: '/projects', label: 'Projects', icon: IconFolders },
  { to: '/process', label: 'Process', icon: IconRoute },
]

const builderItems = [
  { to: '/prompts', label: 'Prompts', icon: IconSparkles },
  { to: '/process-builder', label: 'Process Builder', icon: IconLayoutKanban },
  { to: '/settings', label: 'Settings', icon: IconSettings },
]

function App() {
  const { session, loading, passwordRecovery, clearPasswordRecovery } = useAuth()
  const reset = useAppStore((s) => s.reset)

  useEffect(() => {
    if (!session) reset()
  }, [session, reset])

  if (loading) {
    return (
      <div className={shell.loader}>
        <span>Loading…</span>
      </div>
    )
  }

  if (passwordRecovery && session) {
    return (
      <UpdatePasswordPage
        onDone={clearPasswordRecovery}
        title="Set new password"
        hint="Recovery link accepted. Enter a new password."
      />
    )
  }

  if (!session) {
    return <LoginPage />
  }

  return <AuthenticatedApp />
}

function AuthenticatedApp() {
  const status = useAppStore((s) => s.status)
  const error = useAppStore((s) => s.error)
  const init = useAppStore((s) => s.init)
  const [changePasswordOpen, setChangePasswordOpen] = useState(false)

  useEffect(() => {
    if (status === 'idle') void init()
  }, [init, status])

  if (status === 'loading' || status === 'idle') {
    return (
      <div className={shell.loader}>
        <span>Loading workspace…</span>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className={shell.loader}>
        <div className={shell.errorBox}>
          <h3 style={{ marginTop: 0 }}>Failed to load data</h3>
          <p style={{ color: 'var(--danger)' }}>{error}</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
            Make sure Supabase URL/anon key are set in <code>.env</code> and that{' '}
            <code>supabase/schema.sql</code> has been executed.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={shell.shell}>
      <aside className={shell.sidebar}>
        <div className={shell.brand}>
          <div className={shell.brandMark}>P</div>
          <span>ProAIPrompt</span>
        </div>

        <div className={shell.navSection}>Workspace</div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `${shell.navLink} ${isActive ? shell.navLinkActive : ''}`
            }
          >
            <item.icon className={shell.navIcon} stroke={1.6} />
            <span>{item.label}</span>
          </NavLink>
        ))}

        <div className={shell.navSection}>Builder</div>
        {builderItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `${shell.navLink} ${isActive ? shell.navLinkActive : ''}`
            }
          >
            <item.icon className={shell.navIcon} stroke={1.6} />
            <span>{item.label}</span>
          </NavLink>
        ))}

        <div className={shell.spacer} />
        <div className={shell.userDivider} />
        <ThemeToggle />
        <button
          type="button"
          className={`${shell.navLink} ${shell.navButton}`}
          onClick={() => setChangePasswordOpen(true)}
        >
          <IconKey className={shell.navIcon} stroke={1.6} />
          <span>Change password</span>
        </button>
        <button
          type="button"
          className={`${shell.navLink} ${shell.navButton}`}
          onClick={() => void supabase.auth.signOut()}
        >
          <IconLogout className={shell.navIcon} stroke={1.6} />
          <span>Sign out</span>
        </button>
      </aside>

      <Modal
        opened={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        title="Change password"
        centered
      >
        <UpdatePasswordForm onDone={() => setChangePasswordOpen(false)} />
      </Modal>

      <div className={shell.main}>
        <div className={shell.mainScroll}>
          <Routes>
            <Route path="/" element={<Navigate to="/projects" replace />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectsPage />} />
            <Route path="/prompts" element={<PromptsPage />} />
            <Route path="/prompts/:promptId" element={<PromptsPage />} />
            <Route path="/process-builder" element={<ProcessBuilderPage />} />
            <Route path="/process-builder/:processId" element={<ProcessBuilderPage />} />
            <Route path="/process" element={<ProcessRunnerPage />} />
            <Route path="/process/:projectId" element={<ProcessRunnerPage />} />
            <Route path="/settings/*" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/projects" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  )
}

function ThemeToggle() {
  const { scheme, toggle } = useAppColorScheme()
  const dark = scheme === 'dark'
  return (
    <button type="button" className={`${shell.navLink} ${shell.navButton}`} onClick={toggle}>
      {dark ? <IconSun className={shell.navIcon} stroke={1.6} /> : <IconMoon className={shell.navIcon} stroke={1.6} />}
      <span>{dark ? 'Light theme' : 'Dark theme'}</span>
    </button>
  )
}

export default App
