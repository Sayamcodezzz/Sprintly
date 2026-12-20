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
}) {
  const handleNavigate = (id) => {
    onNavigate?.(id)
    onClose?.()
  }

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

      <nav className="sidebar__nav">
        <ul className="sidebar__list">
          {items.map((item) => {
            const isActive = active === item.id
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`nav-item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNavigate(item.id)}
                >
                  <Icon name={item.icon} size={18} className="nav-item__icon" />
                  <span>{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="upgrade-card">
        <span className="upgrade-card__icon" aria-hidden="true">
          <Icon name="rocket" size={30} />
        </span>
        <h2 className="upgrade-card__title">Build. Track. Grow.</h2>
        <p className="upgrade-card__text">Your productivity companion</p>
        <button type="button" className="upgrade-card__btn">
          Upgrade Plan
        </button>
      </div>
    </aside>
  )
}
