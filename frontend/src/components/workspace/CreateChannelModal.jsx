import { useEffect, useId, useState } from 'react'
import Icon from '../icons/Icon'
import { fetchWorkspaceMembers, getLoggedInUserId, getSavedUser } from '../../api/tasks'

const normalize = (value) => value.trim().toLowerCase().replace(/^#/, '').replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')

export default function CreateChannelModal({ workspaceId, onClose, onCreate }) {
  const [name, setName] = useState('')
  const [type, setType] = useState('PUBLIC')
  const [members, setMembers] = useState([])
  const [selected, setSelected] = useState([])
  const [query, setQuery] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const [memberError, setMemberError] = useState('')
  const [retry, setRetry] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const pickerId = useId()
  const titleId = useId()

  useEffect(() => {
    if (type !== 'PRIVATE') return
    let active = true
    setLoading(true)
    setReady(false)
    setMemberError('')
    fetchWorkspaceMembers(workspaceId).then((response) => {
      if (!active) return
      const rows = response.data || []
      setMembers(rows)
      setSelected((previous) => previous.filter((id) => rows.some((member) => member.id === id)))
      setReady(true)
    }).catch((err) => {
      if (active) setMemberError(err.message || 'Unable to fetch members.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [type, workspaceId, retry])

  useEffect(() => {
    const escape = (event) => {
      if (event.key !== 'Escape' || submitting) return
      if (pickerOpen) setPickerOpen(false)
      else onClose()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [submitting, pickerOpen, onClose])

  const userId = getLoggedInUserId() || getSavedUser()?.id
  const selectable = members.filter((member) => member.user?.id !== userId)
  const search = query.trim().toLowerCase()
  const visible = selectable.filter((member) => !search ||
    [member.user?.name, member.user?.email].some((value) => value?.toLowerCase().includes(search)))
  const selectedMembers = selectable.filter((member) => selected.includes(member.id))
  const toggle = (id) => setSelected((previous) => previous.includes(id) ? previous.filter((value) => value !== id) : [...previous, id])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const normalizedName = normalize(name)
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(normalizedName)) {
      setError('Enter a channel name of 2–40 letters, numbers or hyphens.')
      return
    }
    if (type === 'PRIVATE' && !ready) return
    setSubmitting(true)
    try {
      await onCreate({ name: normalizedName, type, memberIds: type === 'PRIVATE' ? selected : [] })
      onClose()
    } catch (err) {
      setError(err.message || 'Unable to create channel.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="proj-modal-backdrop channel-create-backdrop" onClick={() => { if (!submitting) onClose() }}>
      <section className="proj-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(event) => event.stopPropagation()}>
        <header className="proj-modal__header">
          <div>
            <h2 className="proj-modal__title" id={titleId}>Create a channel</h2>
            <p className="proj-modal__subtitle">Choose who can access this conversation.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} disabled={submitting} aria-label="Close channel creation"><Icon name="x" size={16} /></button>
        </header>
        <form className="proj-modal__form" onSubmit={submit}>
          <label className="proj-field">
            <span className="proj-field__label">Channel name *</span>
            <input className="proj-field__input" value={name} onChange={(event) => setName(event.target.value)}
              placeholder="e.g. development-team" maxLength={40} required autoFocus disabled={submitting} />
          </label>
          <label className="proj-field">
            <span className="proj-field__label">Visibility</span>
            <select className="proj-field__input" value={type} disabled={submitting} onChange={(event) => {
              const value = event.target.value
              setType(value)
              setSelected([])
              setQuery('')
              setReady(false)
              setLoading(value === 'PRIVATE')
              setPickerOpen(value === 'PRIVATE')
              setMemberError('')
            }}>
              <option value="PUBLIC">Public — all workspace members</option>
              <option value="PRIVATE">Private — invited members only</option>
            </select>
          </label>
          {type === 'PRIVATE' && (
            <div className="proj-field proj-private-members">
              <span className="proj-field__label">Channel members</span>
              <button type="button" className="proj-field__input proj-member-trigger" aria-expanded={pickerOpen}
                aria-controls={pickerId} disabled={submitting} onClick={() => setPickerOpen((value) => !value)}>
                <span><Icon name="users" size={15} />{selected.length ? `${selected.length} selected` : 'Select workspace members'}</span>
                <Icon name="chevron-down" size={15} />
              </button>
              {pickerOpen && (
                <div className="proj-member-dropdown" id={pickerId}>
                  <label className="proj-member-search">
                    <Icon name="search" size={14} />
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                      placeholder="Search members…" aria-label="Search workspace members" disabled={submitting} />
                  </label>
                  <div className="proj-member-options" role="group" aria-label="Select channel members">
                    {loading ? <p className="proj-member-message" role="status">Loading workspace members…</p>
                    : memberError ? <div className="proj-member-message" role="alert">{memberError}<button type="button" className="proj-clear-filters" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>
                    : visible.length === 0 ? <p className="proj-member-message">{selectable.length ? 'No matching members.' : 'No other workspace members.'}</p>
                    : visible.map((member) => (
                      <label className="proj-member-option" key={member.id}>
                        <input type="checkbox" checked={selected.includes(member.id)} onChange={() => toggle(member.id)} disabled={submitting} />
                        <span className="proj-member-option__identity"><strong>{member.user?.name || member.user?.email || 'Member'}</strong><small>{member.user?.email}</small></span>
                        <small>{member.role}</small>
                      </label>
                    ))}
                  </div>
                  <div className="proj-member-dropdown__footer"><span>{selected.length} selected</span><button type="button" className="proj-clear-filters" onClick={() => setPickerOpen(false)}>Done</button></div>
                </div>
              )}
              {selectedMembers.length > 0 && <div className="proj-member-picker">{selectedMembers.map((member) => (
                <button type="button" key={member.id} className="proj-member-chip is-selected" disabled={submitting} onClick={() => toggle(member.id)} aria-label={`Remove ${member.user?.name || member.user?.email || 'member'}`}>
                  {member.user?.name || member.user?.email || 'Member'} <Icon name="x" size={12} />
                </button>
              ))}</div>}
              <small className="proj-private-help">You are included automatically. Only you and selected members can view this channel and its messages.</small>
            </div>
          )}
          {error && <p className="proj-modal__error" role="alert">{error}</p>}
          <div className="proj-modal__actions">
            <button type="button" className="btn proj-btn-secondary" disabled={submitting} onClick={onClose}>Cancel</button>
            <button type="submit" className="btn proj-btn-primary" disabled={submitting || (type === 'PRIVATE' && !ready)}>{submitting ? 'Creating…' : 'Create channel'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
