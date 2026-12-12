import { useState } from 'react'
import Dashboard from './pages/Dashboard'
import Workspace from './pages/Workspace'

/**
 * The project has no router, so navigation is driven by the active nav id.
 * Workspace is a first-class destination in the same navigation state as
 * the dashboard sections.
 */
export default function App() {
  const [activeNav, setActiveNav] = useState('projects')

  if (activeNav === 'workspace') {
    return <Workspace onNavigate={setActiveNav} />
  }

  return <Dashboard activeNav={activeNav} onNavigate={setActiveNav} />
}
