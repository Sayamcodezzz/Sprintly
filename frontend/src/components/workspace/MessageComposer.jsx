import { useRef, useState } from 'react'
import Icon from '../icons/Icon'

/**
 * Message composer with attachment, emoji, mention, formatting controls,
 * an expand toggle and a purple send button.
 */
export default function MessageComposer({ onSend, placeholder = 'Type a message...' }) {
  const [value, setValue] = useState('')
  const [expanded, setExpanded] = useState(false)
  const inputRef = useRef(null)

  const submit = (event) => {
    event.preventDefault()
    const text = value.trim()
    if (!text) return
    onSend(text)
    setValue('')
  }

  const insertAtCursor = (text) => {
    const input = inputRef.current
    if (!input) {
      setValue((current) => current + text)
      return
    }
    const start = input.selectionStart ?? value.length
    const end = input.selectionEnd ?? value.length
    const next = value.slice(0, start) + text + value.slice(end)
    setValue(next)
    requestAnimationFrame(() => {
      input.focus()
      const cursor = start + text.length
      input.setSelectionRange(cursor, cursor)
    })
  }

  const wrapSelection = (marker) => {
    const input = inputRef.current
    if (!input) {
      setValue((current) => current + marker + marker)
      return
    }
    const start = input.selectionStart ?? value.length
    const end = input.selectionEnd ?? value.length
    const selected = value.slice(start, end)
    const next =
      value.slice(0, start) + marker + selected + marker + value.slice(end)
    setValue(next)
    requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(
        start + marker.length,
        start + marker.length + selected.length,
      )
    })
  }

  return (
    <form className="composer" onSubmit={submit}>
      <div className={`composer__box ${expanded ? 'is-expanded' : ''}`}>
        <div className="composer__row">
          <button
            type="button"
            className="composer__tool"
            aria-label="Attach a file"
          >
            <Icon name="paperclip" size={16} />
          </button>

          <input
            ref={inputRef}
            type="text"
            className="composer__input"
            placeholder={placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label="Message"
          />

          <div className="composer__actions">
            <button
              type="button"
              className="composer__tool"
              onClick={() => insertAtCursor('😊')}
              aria-label="Insert emoji"
            >
              <Icon name="smile" size={16} />
            </button>
            <button
              type="button"
              className="composer__tool"
              onClick={() => insertAtCursor('@')}
              aria-label="Mention someone"
            >
              <Icon name="at-sign" size={16} />
            </button>
            <button
              type="submit"
              className="composer__send"
              aria-label="Send message"
              disabled={!value.trim()}
            >
              <Icon name="send" size={15} />
            </button>
          </div>
        </div>

        <div className="composer__footer">
          <div className="composer__format">
            <button
              type="button"
              className="composer__format-btn"
              onClick={() => wrapSelection('**')}
              aria-label="Bold"
            >
              <Icon name="bold" size={13} />
            </button>
            <button
              type="button"
              className="composer__format-btn"
              onClick={() => wrapSelection('_')}
              aria-label="Italic"
            >
              <Icon name="italic" size={13} />
            </button>
            <button
              type="button"
              className="composer__format-btn"
              onClick={() => wrapSelection('`')}
              aria-label="Code"
            >
              <Icon name="code" size={13} />
            </button>
            <button
              type="button"
              className="composer__format-btn"
              aria-label="More formatting"
            >
              <Icon name="more-horizontal" size={13} />
            </button>
          </div>

          <button
            type="button"
            className={`composer__expand ${expanded ? 'is-active' : ''}`}
            onClick={() => setExpanded((current) => !current)}
            aria-label={expanded ? 'Collapse composer' : 'Expand composer'}
            aria-pressed={expanded}
          >
            <Icon name="maximize" size={13} />
          </button>
        </div>
      </div>
    </form>
  )
}
