import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '../icons/Icon'
import { useWorkspace } from '../../context/WorkspaceContext'
import { apiRequest } from '../../api'
import { getSavedUser } from '../../api/tasks'
import { createWorkspaceInvite } from '../../services/workspace.service'

const label = (workspace) => workspace?.workspaceName || workspace?.name || 'Workspace'
const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'W'

function WorkspaceIdentity({ workspace, selected = false }) {
  return (
    <>
      <span className="workspace-menu__avatar">{initials(label(workspace))}</span>
      <span className="workspace-menu__identity">
        <strong>{label(workspace)}</strong>
        <small>{workspace.role === 'OWNER' ? 'Owner' : workspace.role === 'MEMBER' ? 'Member' : 'Workspace'}</small>
      </span>
      {selected && <Icon name="check" size={15} />}
    </>
  )
}

function WorkspaceActionDialog({ mode, workspace, onClose, onRename }) {
  const [name, setName] = useState(label(workspace))
  const initialRequest = useRef(null)
  const [link, setLink] = useState('')
  const [expires, setExpires] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(mode === 'invite' && workspace.role === 'OWNER')
  const [error, setError] = useState('')
  const id = useId()
  const owner = workspace.role === 'OWNER'
  const invite = mode === 'invite'
  useEffect(() => {
    const listener = (event) => { if (event.key === 'Escape' && !loading) onClose() }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [loading, onClose])

  const displayInvite = (response) => {
    const url = new URL('/workspace-selection', window.location.origin)
    url.searchParams.set('invite', response.data.token)
    setLink(url.toString())
    setExpires(new Date(response.data.expiresAt).toLocaleDateString())
  }

  useEffect(() => {
    if (!invite || !owner) return
    let cancelled = false
    // Reuse the promise during React StrictMode's effect replay.
    if (!initialRequest.current) initialRequest.current = createWorkspaceInvite(workspace.id)
    initialRequest.current.then((response) => {
      if (!cancelled) displayInvite(response)
    }).catch((err) => {
      if (!cancelled) setError(err.message || 'Unable to generate an invitation.')
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [invite, owner, workspace.id])

  const submit = async (event) => {
    event.preventDefault()
    if (!owner || loading) return
    setError('')
    setLoading(true)
    try {
      if (invite) {
        displayInvite(await createWorkspaceInvite(workspace.id))
      } else {
        const response = await apiRequest(`/api/workspaces/${encodeURIComponent(workspace.id)}`, {
          authenticated: true, method: 'PATCH', body: { name: name.trim() },
        })
        onRename(response.data)
        onClose()
      }
    } catch (err) {
      setError(err.message || 'Unable to complete this action.')
    } finally {
      setLoading(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      setError('Select and copy the invitation link manually.')
    }
  }

  return createPortal(
    <div className="proj-modal-backdrop workspace-action-backdrop" onClick={() => { if (!loading) onClose() }}>
      <section className="proj-modal workspace-action-dialog" role="dialog" aria-modal="true" aria-labelledby={id} onClick={(event) => event.stopPropagation()}>
        <header className="proj-modal__header">
          <div><h2 className="proj-modal__title" id={id}>{invite ? 'Invite members' : 'Workspace settings'}</h2>
            <p className="proj-modal__subtitle">{label(workspace)}</p></div>
          <button type="button" className="icon-btn" disabled={loading} onClick={onClose} aria-label="Close dialog"><Icon name="x" size={16} /></button>
        </header>
        <form className="proj-modal__form" onSubmit={submit}>
          {invite ? (
            <>
              <p className="workspace-menu__help">Share this single-use invitation with your teammate. It expires after 7 days and can be accepted by a verified Sprintly account.</p>
              {loading && <p className="workspace-menu__help" role="status">Generating invitation link…</p>}
              {link && <div className="proj-field">
                <label className="proj-field__label" htmlFor={id + '-link'}>Invitation link</label>
                <input className="proj-field__input" id={id + '-link'} readOnly value={link} onFocus={(event) => event.target.select()} />
                <button type="button" className="btn proj-btn-secondary" onClick={copy}><Icon name={copied ? 'check' : 'copy'} size={15} />{copied ? 'Copied' : 'Copy invitation link'}</button>
                <small className="workspace-menu__help">Expires {expires}</small>
              </div>}
            </>
          ) : (
            <>
              <label className="proj-field"><span className="proj-field__label">Workspace name</span>
                <input className="proj-field__input" value={name} minLength={2} maxLength={50} required onChange={(event) => setName(event.target.value)} disabled={!owner || loading} />
              </label>
              <p className="workspace-menu__help">Your role: {owner ? 'Workspace owner' : 'Workspace member'}</p>
            </>
          )}
          {!owner && <p className="workspace-menu__help">Only workspace owners can {invite ? 'invite members' : 'edit workspace settings'}.</p>}
          {error && <p className="proj-modal__error" role="alert">{error}</p>}
          <div className="proj-modal__actions">
            <button type="button" className="btn proj-btn-secondary" onClick={onClose} disabled={loading}>{link ? 'Done' : 'Close'}</button>
            {owner && (!invite || !link) && <button type="submit" className="btn proj-btn-primary" disabled={loading || (!invite && name.trim().length < 2)}>{loading ? 'Working…' : invite ? 'Retry generating link' : 'Save changes'}</button>}
          </div>
        </form>
      </section>
    </div>, document.body,
  )
}

export default function WorkspaceMenu({ onNavigateAway }) {
  const context = useWorkspace()
  const workspace = context?.activeWorkspace
  const [open, setOpen] = useState(false)
  const [listOpen, setListOpen] = useState(false)
  const [workspaces, setWorkspaces] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [position, setPosition] = useState(null)
  const trigger = useRef(null)
  const panel = useRef(null)
  const panelId = useId()
  const current = workspaces.find((item) => item.id === workspace?.id) || workspace
  const owner = current?.role === 'OWNER'
  const canSwitch = Boolean(workspace?.id) && !loading && !error && !loggingOut &&
    workspaces.some((item) => item.id !== workspace.id)
  const accountEmail = current?.userEmail || getSavedUser()?.email || 'Your account'
  const close = () => { setOpen(false); setListOpen(false) }

  const refresh = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await apiRequest('/api/workspaces', { authenticated: true })
      setWorkspaces(response.data || [])
    } catch (err) {
      setError(err.message || 'Unable to load workspaces.')
    } finally { setLoading(false) }
  }

  const openMenu = () => {
    if (open) { close(); return }
    const rect = trigger.current.getBoundingClientRect()
    setPosition({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 288)),
      bottom: window.innerHeight - rect.top + 8,
      width: Math.min(280, window.innerWidth - 16),
      maxHeight: Math.max(120, rect.top - 16),
    })
    setLogoutError('')
    setOpen(true)
    void refresh()
  }

  useEffect(() => {
    if (!open) return
    const outside = (event) => {
      if (!trigger.current?.contains(event.target) && !panel.current?.contains(event.target)) close()
    }
    const key = (event) => {
      if (event.key === 'Escape') {
        close()
        trigger.current?.focus()
      }
    }
    const resize = () => close()
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', key)
    window.addEventListener('resize', resize)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', key)
      window.removeEventListener('resize', resize)
    }
  }, [open])

  if (!workspace) return null

  const choose = (item) => {
    if (!canSwitch || item.id === workspace.id || !workspaces.some((entry) => entry.id === item.id)) return
    close()
    context.switchWorkspace(item)
    onNavigateAway?.()
  }
  const showDialog = (mode) => { close(); setDialog(mode) }
  const logout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError('')
    try {
      await context.logout()
    } catch (err) {
      setLogoutError(err.message || 'Unable to log out. Please try again.')
    } finally {
      setLoggingOut(false)
    }
  }
  const rename = (updated) => {
    const next = { ...current, ...updated, workspaceName: updated.name }
    context.setWorkspace(next)
    setWorkspaces((items) => items.map((item) => item.id === next.id ? next : item))
  }

  return (
    <div className="workspace-menu">
      <button type="button" ref={trigger} className="workspace-menu__trigger" aria-expanded={open}
        aria-controls={panelId} disabled={loggingOut} onClick={openMenu} aria-label={`Workspace menu for ${label(current)}`}>
        <WorkspaceIdentity workspace={current} />
        <Icon name="chevron-down" size={15} />
      </button>
      {open && position && createPortal(
        <div ref={panel} id={panelId} className="workspace-menu__popover" style={position} aria-label="Workspace menu">
          <button type="button" className="workspace-menu__current" disabled={!canSwitch}
            onClick={() => setListOpen((value) => !value)} aria-expanded={canSwitch && listOpen}
            title={canSwitch ? 'Switch workspace' : loading ? 'Loading workspace memberships' : error ? 'Unable to load memberships' : 'You belong to only this workspace'}>
            <WorkspaceIdentity workspace={current} />
            <Icon name={canSwitch && listOpen ? 'chevron-down' : 'chevron-right'} size={15} />
          </button>
          {loading && <p className="workspace-menu__status" role="status">Loading workspaces…</p>}
          {!loading && error && <div className="workspace-menu__status" role="alert"><p>{error}</p><button type="button" onClick={refresh} disabled={loggingOut} className="workspace-menu__retry">Retry</button></div>}
          {!loading && !error && !canSwitch && !loggingOut && <p className="workspace-menu__status">No other workspaces to switch to.</p>}
          {canSwitch && listOpen && <div className="workspace-menu__list" aria-label="Your workspaces">
            <div className="workspace-menu__account" title={accountEmail}>
              <span className="workspace-menu__account-avatar">{initials(accountEmail.split('@')[0])}</span>
              <span>{accountEmail}</span>
            </div>
            {[...workspaces].sort((a, b) => Number(b.id === workspace.id) - Number(a.id === workspace.id)).map((item) => {
              const selected = item.id === workspace.id
              return (
                <button type="button" className={`workspace-menu__choice ${selected ? 'is-selected' : ''}`}
                  key={item.id} disabled={selected} aria-current={selected ? 'true' : undefined} onClick={() => choose(item)}>
                  <WorkspaceIdentity workspace={item} selected={selected} />
                </button>
              )
            })}
          </div>}
          <div className="workspace-menu__actions">
            <button type="button" disabled={loggingOut} onClick={() => showDialog('settings')}><Icon name="settings" size={17} /><span>Workspace settings</span></button>
            <button type="button" onClick={() => showDialog('invite')} disabled={!owner || loggingOut} title={!owner ? 'Only workspace owners can invite members' : undefined}><Icon name="users" size={17} /><span>Invite members</span></button>
          </div>
          <div className="workspace-menu__actions workspace-menu__session">
            <button type="button" onClick={logout} disabled={loggingOut}>
              <Icon name="log-out" size={17} /><span>{loggingOut ? 'Logging out…' : 'Log out'}</span>
            </button>
            {logoutError && <p className="workspace-menu__logout-error" role="alert">{logoutError}</p>}
          </div>
        </div>, document.body,
      )}
      {dialog && <WorkspaceActionDialog mode={dialog} workspace={current} onClose={() => setDialog(null)} onRename={rename} />}
    </div>
  )
}
