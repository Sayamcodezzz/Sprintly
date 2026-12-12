import { useState } from 'react'
import Icon from '../icons/Icon'

const EMOJI_OPTIONS = ['👍', '🎉', '🔥', '❤️', '🚀']

/**
 * Reaction pills for a message plus a small emoji picker.
 */
export default function MessageReactions({
  messageId,
  reactions = [],
  onToggle,
  onAdd,
}) {
  const [pickerOpen, setPickerOpen] = useState(false)

  return (
    <div className="reactions">
      {reactions.map((reaction) => (
        <button
          key={reaction.emoji}
          type="button"
          className={`reaction ${reaction.active ? 'is-active' : ''}`}
          onClick={() => onToggle(messageId, reaction.emoji)}
          aria-pressed={reaction.active}
          aria-label={`${reaction.emoji} ${reaction.count} reactions`}
        >
          <span className="reaction__emoji">{reaction.emoji}</span>
          <span className="reaction__count">{reaction.count}</span>
        </button>
      ))}

      <div className="reaction-picker">
        <button
          type="button"
          className="reaction-add"
          onClick={() => setPickerOpen((value) => !value)}
          aria-label="Add reaction"
          aria-expanded={pickerOpen}
        >
          <Icon name="smile" size={13} />
        </button>

        {pickerOpen && (
          <div className="reaction-picker__menu" role="menu">
            {EMOJI_OPTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="reaction-picker__option"
                role="menuitem"
                onClick={() => {
                  onAdd(messageId, emoji)
                  setPickerOpen(false)
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
