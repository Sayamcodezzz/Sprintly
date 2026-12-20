import { useState } from 'react'
import Icon from '../../icons/Icon'

/**
 * Small inline editor used for channel name, topic and description.
 * Frontend-only: values are saved into the Workspace's local state.
 */
export default function ChannelEditDialog({
  title,
  value = '',
  multiline = false,
  placeholder,
  onSave,
  onCancel,
}) {
  const [draft, setDraft] = useState(value)

  const handleSubmit = (event) => {
    event.preventDefault()
    const next = draft.trim()
    if (!next) return
    onSave(next)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onCancel()
    }
  }

  return (
    <form className="channel-edit" onSubmit={handleSubmit}>
      <div className="channel-edit__header">
        <h4 className="channel-edit__title">{title}</h4>
        <button
          type="button"
          className="channel-edit__close"
          onClick={onCancel}
          aria-label="Cancel editing"
        >
          <Icon name="x" size={14} />
        </button>
      </div>

      {multiline ? (
        <textarea
          autoFocus
          className="channel-edit__input"
          rows={3}
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <input
          autoFocus
          className="channel-edit__input"
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
      )}

      <div className="channel-edit__actions">
        <button
          type="button"
          className="channel-btn channel-btn--ghost"
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="channel-btn channel-btn--primary"
          disabled={!draft.trim()}
        >
          Save
        </button>
      </div>
    </form>
  )
}
