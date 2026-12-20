import Icon from '../../icons/Icon'

/**
 * A labeled information row used by the channel details tabs. When `onEdit`
 * is provided it renders an edit action; `children` can replace the value.
 */
export default function ChannelInfoField({
  label,
  value,
  onEdit,
  editLabel = 'Edit',
  emptyLabel = 'Not set',
  danger = false,
  action,
  children,
}) {
  return (
    <section className={`channel-field ${danger ? 'channel-field--danger' : ''}`}>
      <div className="channel-field__header">
        <h3 className="channel-field__label">{label}</h3>
        <div className="channel-field__actions">
          {action}
          {onEdit && (
            <button type="button" className="channel-field__edit" onClick={onEdit}>
              <Icon name="pencil" size={12} />
              <span>{editLabel}</span>
            </button>
          )}
        </div>
      </div>

      {children || (
        <p className={`channel-field__value ${!value ? 'is-empty' : ''}`}>
          {value || emptyLabel}
        </p>
      )}
    </section>
  )
}
