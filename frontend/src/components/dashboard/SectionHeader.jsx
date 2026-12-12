import Icon from '../icons/Icon'

/**
 * Shared header for dashboard panels. Renders a title with an optional icon
 * and either a "View All" action or custom children (e.g. a period selector).
 */
export default function SectionHeader({
  icon,
  iconClassName = '',
  title,
  actionLabel,
  onAction,
  children,
}) {
  return (
    <header className="panel__header">
      <h2 className="panel__title">
        {icon && (
          <Icon
            name={icon}
            size={17}
            className={`panel__title-icon ${iconClassName}`}
          />
        )}
        {title}
      </h2>

      {children
        ? children
        : actionLabel && (
            <button type="button" className="panel__link" onClick={onAction}>
              {actionLabel}
              <Icon name="arrow-right" size={14} />
            </button>
          )}
    </header>
  )
}
