import Icon from '../icons/Icon'

/**
 * Initials / brand avatar used across contributors, commits and the header.
 */
export default function Avatar({
  initials,
  color = '#6366f1',
  size = 28,
  icon,
  className = '',
  label,
}) {
  return (
    <span
      className={`avatar ${className}`}
      style={{
        '--avatar-size': `${size}px`,
        '--avatar-color': color,
      }}
      role="img"
      aria-label={label || initials || icon || 'avatar'}
    >
      {icon ? <Icon name={icon} size={Math.round(size * 0.55)} /> : initials}
    </span>
  )
}
