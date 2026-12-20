import Icon from '../icons/Icon'
import Avatar from './Avatar'

export default function DashboardHeader({ user, onMenu }) {
  return (
    <div className="dashboard-header">
      <div className="dashboard-header__left">
        <button
          type="button"
          className="icon-btn dashboard-header__menu"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Icon name="menu" size={18} />
        </button>

        <nav className="breadcrumb" aria-label="Breadcrumb">
          <span className="breadcrumb__item">Projects</span>
          <Icon
            name="chevron-right"
            size={13}
            className="breadcrumb__separator"
          />
          <span className="breadcrumb__current">Sprintly Dashboard</span>
        </nav>
      </div>

      <Avatar
        initials={user.initials}
        color={user.color}
        size={30}
        label={user.name}
        className="dashboard-header__avatar"
      />
    </div>
  )
}
