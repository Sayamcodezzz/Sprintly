import { useEffect, useState } from 'react'
import Sidebar from '../components/dashboard/Sidebar'
import Icon from '../components/icons/Icon'
import { navItems } from '../data/dashboardData'
import { getSavedUser } from '../api/tasks'
import { getGreeting } from '../utils/greeting'

export default function Assistant({ activeWorkspace, onNavigate }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [greeting, setGreeting] = useState(() => getGreeting())
  const [prompt, setPrompt] = useState('')
  const [notice, setNotice] = useState('')
  const user = getSavedUser()
  const name = user?.name?.trim() || activeWorkspace?.userName?.trim() || 'there'

  useEffect(() => {
    const update = () => setGreeting(getGreeting())
    const timer = window.setInterval(update, 30000)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', update)
    }
  }, [])

  const submit = (event) => {
    event.preventDefault()
    if (!prompt.trim()) return
    // Static preview: preserve the draft without making an AI or network request.
    setNotice('The assistant is not connected yet. Your draft is still here.')
  }

  return (
    <div className="app assistant-app">
      <div className="app-shell assistant-shell">
        <Sidebar items={navItems} active="assistant" onNavigate={onNavigate}
          open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-hidden="true" />}
        <main className="assistant-main" id="assistant">
          <header className="assistant-topbar">
            <button type="button" className="dashboard-header__menu" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <Icon name="menu" size={20} />
            </button>
            <span className="assistant-workspace">{activeWorkspace?.workspaceName || activeWorkspace?.name}</span>
          </header>
          <div className="assistant-stage">
            <section className="assistant-content" aria-labelledby="assistant-greeting">
              <span className="assistant-mark" aria-hidden="true"><Icon name="sparkles" size={30} /></span>
              <h1 id="assistant-greeting">{greeting}, {name}</h1>
              <p className="assistant-intro">What would you like to work on today?</p>
              <form className="assistant-composer" onSubmit={submit}>
                <label className="assistant-label" htmlFor="assistant-prompt">Your prompt</label>
                <textarea id="assistant-prompt" rows={3} placeholder="Ask anything about your work…"
                  value={prompt} onChange={(event) => { setPrompt(event.target.value); setNotice('') }} />
                <div className="assistant-composer-footer">
                  <span>Preview · AI not connected</span>
                  <button type="submit" className="assistant-send" disabled={!prompt.trim()} aria-label="Send prompt" title="Send prompt">
                    <Icon name="arrow-right" size={19} />
                  </button>
                </div>
              </form>
              {notice && <p className="assistant-notice" role="status">{notice}</p>}
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}
