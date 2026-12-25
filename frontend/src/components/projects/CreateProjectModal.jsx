import { useEffect, useId, useState } from 'react'
import Icon from '../icons/Icon'
import { fetchWorkspaceMembers, getLoggedInUserId, getSavedUser } from '../../api/tasks'

export default function CreateProjectModal({
  isOpen,
  workspaceId,
  onClose,
  onCreateProject,
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState('PUBLIC')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [selectedMemberIds, setSelectedMemberIds] = useState([])
  const [members, setMembers] = useState([])
  const [memberQuery, setMemberQuery] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [membersLoading, setMembersLoading] = useState(false)
  const [membersReady, setMembersReady] = useState(false)
  const [membersError, setMembersError] = useState('')
  const [reloadMembers, setReloadMembers] = useState(0)
  const pickerId = useId()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setName('')
    setDescription('')
    setVisibility('PUBLIC')
    setStartDate('')
    setDueDate('')
    setSelectedMemberIds([])
    setMembers([])
    setMembersReady(false)
    setMembersLoading(false)
    setMembersError('')
    setPickerOpen(false)
    setMemberQuery('')
    setError('')
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || visibility !== 'PRIVATE' || !workspaceId) return
    let active = true
    setMembersLoading(true)
    setMembersReady(false)
    setMembersError('')
    fetchWorkspaceMembers(workspaceId)
      .then((response) => {
        if (!active) return
        const workspaceMembers = response.data || []
        setMembers(workspaceMembers)
        setSelectedMemberIds((previous) => previous.filter((id) => workspaceMembers.some((member) => member.id === id)))
        setMembersReady(true)
      })
      .catch((err) => {
        if (active) setMembersError(err.message || 'Unable to load workspace members.')
      })
      .finally(() => { if (active) setMembersLoading(false) })
    return () => { active = false }
  }, [isOpen, visibility, workspaceId, reloadMembers])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) {
        if (pickerOpen) setPickerOpen(false)
        else onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, pickerOpen, submitting])

  if (!isOpen) return null

  const userId = getLoggedInUserId() || getSavedUser()?.id
  const currentMemberId = members.find((member) => member.user?.id === userId)?.id
  const selectableMembers = members.filter((member) => member.id !== currentMemberId)
  const query = memberQuery.trim().toLowerCase()
  const filteredMembers = selectableMembers.filter((member) =>
    [member.user?.name, member.user?.email].some((value) => value?.toLowerCase().includes(query)))
  const selectedMembers = selectableMembers.filter((member) => selectedMemberIds.includes(member.id))

  const changeVisibility = (value) => {
    setVisibility(value)
    setPickerOpen(value === 'PRIVATE')
    setSelectedMemberIds([])
    setMemberQuery('')
    setMembersReady(false)
    setMembersLoading(value === 'PRIVATE')
    setMembersError('')
  }

  const toggleMember = (memberId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (trimmedName.length < 2) {
      setError('Project name must be at least 2 characters.')
      return
    }
    if (trimmedName.length > 100) {
      setError('Project name cannot exceed 100 characters.')
      return
    }

    if (startDate && dueDate && dueDate < startDate) {
      setError('Due date cannot be earlier than start date.')
      return
    }

    const payload = {
      name: trimmedName,
      description: description.trim() || null,
      visibility,
      startDate: startDate || null,
      dueDate: dueDate || null,
      memberIds: visibility === 'PRIVATE' ? selectedMemberIds : [],
    }

    if (visibility === 'PRIVATE' && !membersReady) {
      setError('Wait for workspace members to load before creating a private project.')
      return
    }
    setSubmitting(true)
    try {
      await onCreateProject(payload)
      onClose()
    } catch (err) {
      setError(err.message || 'Could not create project.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="proj-modal-backdrop" onClick={() => { if (!submitting) onClose() }}>
      <div
        className="proj-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="proj-modal__header">
          <div>
            <h2 id="create-project-title" className="proj-modal__title">
              Create New Project
            </h2>
            <p className="proj-modal__subtitle">
              Create a project and choose who can access it.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
            disabled={submitting}
          >
            <Icon name="x" size={16} />
          </button>
        </header>

        <form className="proj-modal__form" onSubmit={handleSubmit}>
          <label className="proj-field">
            <span className="proj-field__label">Project Name *</span>
            <input
              type="text"
              className="proj-field__input"
              placeholder="e.g. Sprintly Web App"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              disabled={submitting}
              autoFocus
              required
            />
          </label>

          <label className="proj-field">
            <span className="proj-field__label">Description</span>
            <textarea
              className="proj-field__input proj-field__textarea"
              rows={3}
              placeholder="Brief overview of this project..."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting}
            />
          </label>

          <div className="proj-field-row">
            <label className="proj-field">
              <span className="proj-field__label">Visibility</span>
              <select
                className="proj-field__input"
                value={visibility}
                onChange={(event) => changeVisibility(event.target.value)}
                disabled={submitting}
              >
                <option value="PUBLIC">Public (all workspace members)</option>
                <option value="PRIVATE">Private (selected members only)</option>
              </select>
            </label>

          </div>

          {visibility === 'PRIVATE' && (
            <div className="proj-field proj-private-members">
              <span className="proj-field__label">Project members</span>
              <button type="button" className="proj-field__input proj-member-trigger"
                aria-expanded={pickerOpen} aria-controls={pickerId}
                onClick={() => setPickerOpen((value) => !value)} disabled={submitting}>
                <span>
                  <Icon name="users" size={15} />
                  {selectedMemberIds.length ? `${selectedMemberIds.length} member${selectedMemberIds.length === 1 ? '' : 's'} selected` : 'Select workspace members'}
                </span>
                <Icon name="chevron-down" size={16} />
              </button>
              {pickerOpen && (
                <div className="proj-member-dropdown" id={pickerId}>
                  <label className="proj-member-search">
                    <Icon name="search" size={14} />
                    <input type="search" value={memberQuery}
                      onChange={(event) => setMemberQuery(event.target.value)}
                      placeholder="Search members…" aria-label="Search workspace members" disabled={submitting} />
                  </label>
                  <div className="proj-member-options" role="group" aria-label="Select project members">
                    {membersLoading ? <p className="proj-member-message" role="status">Loading workspace members…</p>
                      : membersError ? <div className="proj-member-message" role="alert">
                        {membersError}
                        <button type="button" className="proj-clear-filters" onClick={() => setReloadMembers((value) => value + 1)}>Retry</button>
                      </div>
                      : filteredMembers.length === 0 ? <p className="proj-member-message">
                        {selectableMembers.length === 0 ? 'No other workspace members.' : 'No matching members.'}
                      </p>
                      : filteredMembers.map((member) => (
                        <label className="proj-member-option" key={member.id}>
                          <input type="checkbox" checked={selectedMemberIds.includes(member.id)}
                            onChange={() => toggleMember(member.id)} disabled={submitting} />
                          <span className="proj-member-option__identity">
                            <strong>{member.user?.name || member.user?.email || 'Member'}</strong>
                            {member.user?.email && <small>{member.user.email}</small>}
                          </span>
                          <small>{member.role}</small>
                        </label>
                      ))}
                  </div>
                  <div className="proj-member-dropdown__footer">
                    <span>{selectedMemberIds.length} selected</span>
                    <button type="button" className="proj-clear-filters" onClick={() => setPickerOpen(false)}>Done</button>
                  </div>
                </div>
              )}
              {selectedMembers.length > 0 && (
                <div className="proj-member-picker">
                  {selectedMembers.map((member) => (
                    <button key={member.id} type="button" className="proj-member-chip is-selected"
                      onClick={() => toggleMember(member.id)} disabled={submitting}
                      aria-label={`Remove ${member.user?.name || member.user?.email || 'member'}`}>
                      {member.user?.name || member.user?.email || 'Member'} <Icon name="x" size={12} />
                    </button>
                  ))}
                </div>
              )}
              <small className="proj-private-help">You are included automatically. Selected members and workspace owners can access this private project.</small>
            </div>
          )}

          <div className="proj-field-row">
            <label className="proj-field">
              <span className="proj-field__label">Start Date</span>
              <input
                type="date"
                className="proj-field__input"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                disabled={submitting}
              />
            </label>

            <label className="proj-field">
              <span className="proj-field__label">Due Date</span>
              <input
                type="date"
                className="proj-field__input"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                disabled={submitting}
              />
            </label>
          </div>


          {error && (
            <p className="proj-modal__error" role="alert">
              {error}
            </p>
          )}

          <div className="proj-modal__actions">
            <button
              type="button"
              className="btn proj-btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn proj-btn-primary"
              disabled={submitting || !workspaceId || (visibility === 'PRIVATE' && !membersReady)}
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
