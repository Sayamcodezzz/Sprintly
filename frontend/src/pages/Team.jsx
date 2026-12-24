import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Sidebar from '../components/dashboard/Sidebar'
import Avatar from '../components/dashboard/Avatar'
import SectionHeader from '../components/dashboard/SectionHeader'
import Icon from '../components/icons/Icon'
import { fetchWorkspaceMembers, getLoggedInUserId, getSavedUser } from '../api/tasks'
import { navItems } from '../data/dashboardData'

const AVATAR_COLORS = [
  '#8b5cf6',
  '#3b82f6',
  '#22c55e',
  '#eab308',
  '#ec4899',
  '#6366f1',
]

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getAvatarColor(name) {
  if (!name) return AVATAR_COLORS[0]
  let total = 0
  for (let i = 0; i < name.length; i += 1) {
    total += name.charCodeAt(i)
  }
  return AVATAR_COLORS[total % AVATAR_COLORS.length]
}

function formatJoinedDate(dateValue) {
  if (!dateValue) return '—'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function Team({ activeWorkspace, onNavigate }) {
  const searchInputRef = useRef(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState('grid')

  const [selectedMember, setSelectedMember] = useState(null)
  const [inviteNoticeOpen, setInviteNoticeOpen] = useState(false)

  const loggedInUserId = getLoggedInUserId()
  const savedUser = getSavedUser()

  const workspaceName =
    activeWorkspace?.workspaceName || activeWorkspace?.name || 'Workspace'

  const loadMembers = useCallback(async () => {
    if (!activeWorkspace?.id) {
      setLoading(false)
      setError('Please select a workspace first to view team members.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await fetchWorkspaceMembers(activeWorkspace.id)
      setMembers(response.data || [])
    } catch (err) {
      setError(err.message || 'Failed to load workspace members.')
    } finally {
      setLoading(false)
    }
  }, [activeWorkspace?.id])

  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
      if (event.key === 'Escape') {
        setSelectedMember(null)
        setInviteNoticeOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const currentMember = useMemo(() => {
    if (!loggedInUserId) return null
    return members.find((item) => item.user?.id === loggedInUserId) || null
  }, [members, loggedInUserId])

  const headerUser = currentMember?.user || savedUser || {
    name: activeWorkspace?.userName || 'User',
  }

  const departments = useMemo(() => {
    const unique = new Set()
    members.forEach((member) => {
      if (member.department && member.department.trim()) {
        unique.add(member.department.trim())
      }
    })
    return Array.from(unique).sort()
  }, [members])

  const stats = useMemo(() => {
    const ownerCount = members.filter((item) => item.role === 'OWNER').length
    const memberCount = members.filter((item) => item.role === 'MEMBER').length
    return [
      {
        id: 'total',
        label: 'Total Members',
        value: members.length,
        icon: 'users',
        accent: 'purple',
      },
      {
        id: 'owners',
        label: 'Owners',
        value: ownerCount,
        icon: 'trophy',
        accent: 'yellow',
      },
      {
        id: 'members',
        label: 'Members',
        value: memberCount,
        icon: 'check-circle',
        accent: 'blue',
      },
      {
        id: 'departments',
        label: 'Departments',
        value: departments.length,
        icon: 'folder',
        accent: 'green',
      },
    ]
  }, [members, departments.length])

  const departmentCounts = useMemo(() => {
    const counts = new Map()
    members.forEach((member) => {
      const key = member.department?.trim() || 'Unassigned'
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [members])

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return members.filter((member) => {
      if (roleFilter !== 'ALL' && member.role !== roleFilter) {
        return false
      }
      if (departmentFilter !== 'ALL') {
        const dept = member.department?.trim() || 'Unassigned'
        if (dept !== departmentFilter) return false
      }
      if (query) {
        const name = (member.user?.name || '').toLowerCase()
        const email = (member.user?.email || '').toLowerCase()
        const designation = (member.designation || '').toLowerCase()
        const department = (member.department || '').toLowerCase()
        if (
          !name.includes(query) &&
          !email.includes(query) &&
          !designation.includes(query) &&
          !department.includes(query)
        ) {
          return false
        }
      }
      return true
    })
  }, [members, roleFilter, departmentFilter, searchQuery])

  const renderAvatar = (user, size = 40, className = '') => {
    const name = user?.name || 'Member'
    if (user?.avatar) {
      return (
        <img
          src={user.avatar}
          alt={name}
          className={`team-avatar-img ${className}`}
          style={{ width: size, height: size }}
        />
      )
    }
    return (
      <Avatar
        initials={getInitials(name)}
        color={getAvatarColor(name)}
        size={size}
        label={name}
        className={className}
      />
    )
  }

  return (
    <div className="app">
      <div className="app-shell">
        <Sidebar
          items={navItems}
          active="team"
          onNavigate={onNavigate}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {sidebarOpen && (
          <div
            className="sidebar-overlay"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="main team-main" id="team">
          {/* Top Bar (matches DashboardHeader) */}
          <div className="dashboard-header">
            <div className="dashboard-header__left">
              <button
                type="button"
                className="icon-btn dashboard-header__menu"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
              >
                <Icon name="menu" size={18} />
              </button>

              <nav className="breadcrumb" aria-label="Breadcrumb">
                <span className="breadcrumb__item">{workspaceName}</span>
                <Icon
                  name="chevron-right"
                  size={13}
                  className="breadcrumb__separator"
                />
                <span className="breadcrumb__current">Team</span>
              </nav>
            </div>

            {renderAvatar(headerUser, 30, 'dashboard-header__avatar')}
          </div>

          {/* Page Header Card (matches ProjectHeader) */}
          <section className="project-header team-header" aria-labelledby="team-title">
            <div className="project-header__main">
              <span className="team-header__logo" aria-hidden="true">
                <Icon name="users" size={26} />
              </span>

              <div className="project-header__info">
                <div className="project-title-row">
                  <h1 id="team-title" className="project-title">
                    Team Members
                  </h1>
                  <span className="live-badge">
                    <span className="live-badge__dot" aria-hidden="true" />
                    {members.length} active
                  </span>
                </div>

                <p className="project-desc">
                  Directory of people collaborating in {workspaceName}, their roles, and departments.
                </p>
              </div>
            </div>

            <div className="project-header__actions">
              <button
                type="button"
                className="btn btn--sync"
                onClick={loadMembers}
                disabled={loading}
              >
                <Icon name="sync" size={15} />
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
              <button
                type="button"
                className="btn team-btn-primary"
                onClick={() => setInviteNoticeOpen(true)}
              >
                <Icon name="plus" size={15} />
                Invite Member
              </button>
            </div>
          </section>

          {/* Summary Stats Row (reuses stats-grid & stat-card) */}
          <section className="stats-grid" aria-label="Team summary statistics">
            {stats.map((stat) => (
              <article
                key={stat.id}
                className={`stat-card accent-${stat.accent}`}
              >
                <span className="stat-card__icon">
                  <Icon name={stat.icon} size={18} />
                </span>
                <div className="stat-card__meta">
                  <span className="stat-card__value">{stat.value}</span>
                  <span className="stat-card__label">{stat.label}</span>
                </div>
              </article>
            ))}
          </section>

          {/* Error Banner */}
          {error && (
            <div className="team-error" role="alert">
              <Icon name="info" size={16} />
              <span>{error}</span>
            </div>
          )}

          {/* Filter Toolbar + Members Directory */}
          <div className="team-grid">
            <section className="panel team-directory">
              <SectionHeader
                icon="users"
                iconClassName="accent-purple"
                title={`Workspace Directory (${filteredMembers.length})`}
              >
                <div className="team-view-toggle" role="tablist" aria-label="Member view">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'grid'}
                    className={`team-view-toggle__btn ${viewMode === 'grid' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    title="Grid view"
                  >
                    <Icon name="grid" size={14} />
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'list'}
                    className={`team-view-toggle__btn ${viewMode === 'list' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    title="List view"
                  >
                    <Icon name="list" size={14} />
                  </button>
                </div>
              </SectionHeader>

              <div className="team-toolbar">
                <label className="channel-search team-search">
                  <Icon name="search" size={14} className="channel-search__icon" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    className="channel-search__input"
                    placeholder="Search by name, email, role or department..."
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      className="team-search__clear"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <Icon name="x" size={13} />
                    </button>
                  ) : (
                    <kbd className="channel-search__kbd">⌘ K</kbd>
                  )}
                </label>

                <div className="team-filters">
                  <div className="select-wrap">
                    <select
                      className="select"
                      value={roleFilter}
                      onChange={(event) => setRoleFilter(event.target.value)}
                      aria-label="Filter by role"
                    >
                      <option value="ALL">All Roles</option>
                      <option value="OWNER">Owner</option>
                      <option value="MEMBER">Member</option>
                    </select>
                    <Icon
                      name="chevron-down"
                      size={13}
                      className="select-wrap__chevron"
                    />
                  </div>

                  <div className="select-wrap">
                    <select
                      className="select"
                      value={departmentFilter}
                      onChange={(event) => setDepartmentFilter(event.target.value)}
                      aria-label="Filter by department"
                    >
                      <option value="ALL">All Departments</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                      {members.some((m) => !m.department?.trim()) && (
                        <option value="Unassigned">Unassigned</option>
                      )}
                    </select>
                    <Icon
                      name="chevron-down"
                      size={13}
                      className="select-wrap__chevron"
                    />
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="team-loading">
                  <span className="team-spinner" aria-hidden="true" />
                  <p>Loading team members...</p>
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="team-empty">
                  <Icon name="users" size={24} className="team-empty__icon" />
                  <p className="team-empty__title">No members found</p>
                  <p className="team-empty__text">
                    {members.length === 0
                      ? 'This workspace does not have any members returned yet.'
                      : 'Try adjusting your search or filter selections.'}
                  </p>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="team-cards">
                  {filteredMembers.map((member) => {
                    const user = member.user || {}
                    const isYou = loggedInUserId && user.id === loggedInUserId
                    const roleClass =
                      member.role === 'OWNER' ? 'badge--closed' : 'badge--open'

                    return (
                      <article
                        key={member.id}
                        className={`team-card ${selectedMember?.id === member.id ? 'is-selected' : ''}`}
                        onClick={() => setSelectedMember(member)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setSelectedMember(member)
                          }
                        }}
                      >
                        <div className="team-card__top">
                          {renderAvatar(user, 42)}
                          <span className={`badge ${roleClass}`}>
                            {member.role}
                          </span>
                        </div>

                        <div className="team-card__identity">
                          <h3 className="team-card__name">
                            {user.name || 'Unnamed User'}
                            {isYou && <span className="team-you-tag">You</span>}
                          </h3>
                          <p className="team-card__email">{user.email || '—'}</p>
                        </div>

                        <div className="team-card__meta">
                          {member.designation && (
                            <span className="team-meta-chip">
                              {member.designation}
                            </span>
                          )}
                          {member.department && (
                            <span className="team-meta-chip team-meta-chip--subtle">
                              {member.department}
                            </span>
                          )}
                          {!member.designation && !member.department && (
                            <span className="team-meta-empty">
                              No designation added
                            </span>
                          )}
                        </div>

                        <div className="team-card__footer">
                          <span className="meta-item">
                            <Icon name="calendar" size={13} />
                            Joined {formatJoinedDate(member.joinedAt)}
                          </span>
                          <Icon name="chevron-right" size={14} className="team-card__arrow" />
                        </div>
                      </article>
                    )
                  })}
                </div>
              ) : (
                <div className="team-table-wrap">
                  <table className="team-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Role</th>
                        <th>Designation</th>
                        <th>Department</th>
                        <th>Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMembers.map((member) => {
                        const user = member.user || {}
                        const isYou = loggedInUserId && user.id === loggedInUserId
                        const roleClass =
                          member.role === 'OWNER' ? 'badge--closed' : 'badge--open'

                        return (
                          <tr
                            key={member.id}
                            className={selectedMember?.id === member.id ? 'is-selected' : ''}
                            onClick={() => setSelectedMember(member)}
                          >
                            <td>
                              <div className="team-table__member">
                                {renderAvatar(user, 32)}
                                <div className="team-table__info">
                                  <span className="team-table__name">
                                    {user.name || 'Unnamed User'}
                                    {isYou && <span className="team-you-tag">You</span>}
                                  </span>
                                  <span className="team-table__email">
                                    {user.email || '—'}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`badge ${roleClass}`}>
                                {member.role}
                              </span>
                            </td>
                            <td>{member.designation || '—'}</td>
                            <td>{member.department || '—'}</td>
                            <td className="team-table__date">
                              {formatJoinedDate(member.joinedAt)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Departments Overview Side Panel (reuses panel & bar styles) */}
            <aside className="panel team-side-panel">
              <SectionHeader
                icon="bar-chart"
                iconClassName="accent-purple"
                title="Departments"
              />

              {departmentCounts.length === 0 ? (
                <p className="team-side-empty">No department data yet.</p>
              ) : (
                <ul className="team-dept-list">
                  {departmentCounts.map((dept, index) => {
                    const accentList = ['purple', 'blue', 'green', 'yellow']
                    const accent = accentList[index % accentList.length]
                    const percent = members.length
                      ? Math.round((dept.count / members.length) * 100)
                      : 0

                    return (
                      <li key={dept.name} className={`team-dept accent-${accent}`}>
                        <div className="team-dept__top">
                          <span className="team-dept__name">{dept.name}</span>
                          <span className="team-dept__count">
                            {dept.count} {dept.count === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                        <div className="contributor__bar">
                          <span
                            className="contributor__bar-fill"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}

              <div className="team-side-note">
                <Icon name="info" size={14} />
                <p>
                  Member data is loaded directly from{' '}
                  <code>GET /api/workspaces/:workspaceId/members</code>.
                </p>
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* Member Details Modal */}
      {selectedMember && (
        <div
          className="team-modal-backdrop"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="team-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="team-modal__header">
              <div className="team-modal__profile">
                {renderAvatar(selectedMember.user, 48)}
                <div>
                  <h2 id="member-detail-title" className="team-modal__title">
                    {selectedMember.user?.name || 'Unnamed User'}
                  </h2>
                  <p className="team-modal__subtitle">
                    {selectedMember.user?.email || '—'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedMember(null)}
                aria-label="Close member details"
              >
                <Icon name="x" size={16} />
              </button>
            </header>

            <dl className="team-detail-list">
              <div className="team-detail-row">
                <dt>Role</dt>
                <dd>
                  <span
                    className={`badge ${
                      selectedMember.role === 'OWNER'
                        ? 'badge--closed'
                        : 'badge--open'
                    }`}
                  >
                    {selectedMember.role}
                  </span>
                </dd>
              </div>
              <div className="team-detail-row">
                <dt>Designation</dt>
                <dd>{selectedMember.designation || 'Not specified'}</dd>
              </div>
              <div className="team-detail-row">
                <dt>Department</dt>
                <dd>{selectedMember.department || 'Not specified'}</dd>
              </div>
              <div className="team-detail-row">
                <dt>Joined</dt>
                <dd>{formatJoinedDate(selectedMember.joinedAt)}</dd>
              </div>
            </dl>

            <footer className="team-modal__footer">
              <button
                type="button"
                className="btn team-btn-secondary"
                onClick={() => setSelectedMember(null)}
              >
                Close
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Honest Invite Member Notice Modal */}
      {inviteNoticeOpen && (
        <div
          className="team-modal-backdrop"
          onClick={() => setInviteNoticeOpen(false)}
        >
          <div
            className="team-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="team-modal__header">
              <div>
                <h2 id="invite-modal-title" className="team-modal__title">
                  Invite Team Member
                </h2>
                <p className="team-modal__subtitle">
                  {workspaceName}
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setInviteNoticeOpen(false)}
                aria-label="Close invite modal"
              >
                <Icon name="x" size={16} />
              </button>
            </header>

            <div className="team-notice-box">
              <Icon name="info" size={16} />
              <p>
                Workspace invitations are not available yet because the backend
                does not expose an invite creation endpoint in{' '}
                <code>workspace.routes.js</code>.
              </p>
            </div>

            <footer className="team-modal__footer">
              <button
                type="button"
                className="btn team-btn-secondary"
                onClick={() => setInviteNoticeOpen(false)}
              >
                Got it
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  )
}
