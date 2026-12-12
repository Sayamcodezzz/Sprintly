import { useEffect, useRef, useState } from 'react'
import Icon from '../../icons/Icon'

const NOTIFICATION_OPTIONS = ['All new posts', 'Mentions only', 'Nothing']

/**
 * Modal header with channel identity, close action and quick controls.
 */
export default function ChannelModalHeader({
  channel,
  details,
  onClose,
  onUpdateDetails,
}) {
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [huddleActive, setHuddleActive] = useState(false)
  const notifyRef = useRef(null)

  useEffect(() => {
    if (!notifyOpen) return undefined

    const handleOutside = (event) => {
      if (notifyRef.current && !notifyRef.current.contains(event.target)) {
        setNotifyOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [notifyOpen])

  return (
    <div className="channel-modal__top">
      <div className="channel-modal__header">
        <div className="channel-modal__title-row">
          <span className="channel-modal__channel-icon">
            <Icon
              name={details.isPrivate ? 'lock' : 'hash'}
              size={18}
              strokeWidth={2}
            />
          </span>
          <h2 className="channel-modal__title" id="channel-modal-title">
            {channel.name}
          </h2>
        </div>

        <button
          type="button"
          className="channel-modal__close"
          onClick={onClose}
          aria-label="Close channel details"
        >
          <Icon name="x" size={18} />
        </button>
      </div>

      <div className="channel-modal__controls">
        <button
          type="button"
          className={`channel-control ${details.starred ? 'is-active' : ''}`}
          onClick={() => onUpdateDetails({ starred: !details.starred })}
          aria-pressed={details.starred}
        >
          <Icon name="star" size={14} />
          <span>{details.starred ? 'Starred' : 'Star'}</span>
        </button>

        <div className="channel-control-wrap" ref={notifyRef}>
          <button
            type="button"
            className="channel-control"
            onClick={() => setNotifyOpen((value) => !value)}
            aria-expanded={notifyOpen}
            aria-haspopup="menu"
          >
            <Icon name="bell" size={14} />
            <span>{details.notification}</span>
            <Icon name="chevron-down" size={12} />
          </button>

          {notifyOpen && (
            <div className="channel-notify-menu" role="menu">
              {NOTIFICATION_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="menuitem"
                  className={`channel-notify-option ${
                    details.notification === option ? 'is-active' : ''
                  }`}
                  onClick={() => {
                    onUpdateDetails({ notification: option })
                    setNotifyOpen(false)
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className={`channel-control ${huddleActive ? 'is-active' : ''}`}
          onClick={() => setHuddleActive((value) => !value)}
          aria-pressed={huddleActive}
        >
          <Icon name="headphones" size={14} />
          <span>{huddleActive ? 'Huddle active' : 'Huddle'}</span>
        </button>
      </div>
    </div>
  )
}
