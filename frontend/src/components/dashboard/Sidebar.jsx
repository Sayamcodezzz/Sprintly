import Icon from '../icons/Icon'

/**
 * Fixed navigation rail. On mobile it becomes an off-canvas drawer
 * controlled by the `open` prop.
 */
export default function Sidebar({
  items,
  active,
  onNavigate,
  open = false,
  onClose,
  workspace = null,
  user = null,
  badgeCounts = {},
  onSwitchWorkspace,
  onLogout,
  promoTitle = 'Build. Track. Grow.',
  promoText = 'Your productivity companion',
  promoButtonLabel = 'Upgrade Plan',
}) {
  const handleNavigate = (id) => {
    onNavigate?.(id)
    onClose?.()
  }

  const workspaceLabel = workspace?.workspaceName || workspace?.name || ''
  const userName = user?.name || ''
  const userEmail = user?.email || ''
  const userInitial = userName ? userName.charAt(0).toUpperCase() : 'U'

  return (
    <aside
      className={`sidebar ${open ? 'is-open' : ''}`}
      aria-label="Primary navigation"
    >
      <div className="sidebar__top">
        <a className="brand" href="#dashboard" aria-label="Sprintly home">
          <span className="brand__mark">
            <Icon name="bolt" size={16} />
          </span>
          <span className="brand__name">Sprintly</span>
        </a>
        <button
          type="button"
          className="sidebar__close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <Icon name="x" size={18} />
        </button>
      </div>

      {workspaceLabel && (
        <button
          type="button"
          className="sidebar-workspace"
          onClick={onSwitchWorkspace}
          title="Switch workspace"
        >
          <span className="sidebar-workspace__icon">
            {workspaceLabel.charAt(0).toUpperCase()}
          </span>
          <span className="sidebar-workspace__info">
            <span className="sidebar-workspace__name">{workspaceLabel}</span>
            <span className="sidebar-workspace__sub">Workspace</span>
          </span>
          <Icon
            name="chevron-down"
            size={14}
            className="sidebar-workspace__chevron"
          />
        </button>
      )}

      <nav className="sidebar__nav">
        <ul className="sidebar__list">
          {items.map((item) => {
            const isActive = active === item.id
            const badge = badgeCounts[item.id]
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`nav-item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNavigate(item.id)}
                >
                  <Icon name={item.icon} size={18} className="nav-item__icon" />
                  <span className="nav-item__label">{item.label}</span>
                  {badge !== undefined && badge !== null && badge > 0 && (
                    <span
                      className={`nav-item__badge ${
                        item.id === 'workspace' ? 'is-alert' : ''
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="upgrade-card">
        <span className="upgrade-card__icon" aria-hidden="true">
          <Icon name="sparkles" size={26} />
        </span>
        <h2 className="upgrade-card__title">{promoTitle}</h2>
        <p className="upgrade-card__text">{promoText}</p>
        <button type="button" className="upgrade-card__btn">
          {promoButtonLabel}
        </button>
      </div>

      {userName && (
        <div className="sidebar-user">
          <span className="sidebar-user__avatar">{userInitial}</span>
          <div className="sidebar-user__info">
            <span className="sidebar-user__name">{userName}</span>
            {userEmail && (
              <span className="sidebar-user__email">{userEmail}</span>
            )}
          </div>
          {onLogout && (
            <button
              type="button"
              className="sidebar-user__logout"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
            >
              <Icon name="log-out" size={14} />
            </button>
          )}
        </div>
      )}
    </aside>
  )
}
