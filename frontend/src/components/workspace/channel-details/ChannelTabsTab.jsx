import { useState } from 'react'
import Icon from '../../icons/Icon'

/**
 * Tabs tab: manage the tabs pinned to the channel.
 */
export default function ChannelTabsTab({ details, onUpdateDetails }) {
  const [adding, setAdding] = useState(false)
  const [label, setLabel] = useState('')
  const tabs = details.tabs || []

  const toggleTab = (id) => {
    onUpdateDetails({
      tabs: tabs.map((tab) =>
        tab.id === id ? { ...tab, hidden: !tab.hidden } : tab,
      ),
    })
  }

  const removeTab = (id) => {
    onUpdateDetails({ tabs: tabs.filter((tab) => tab.id !== id) })
  }

  const addTab = (event) => {
    event.preventDefault()
    const nextLabel = label.trim()
    if (!nextLabel) return
    onUpdateDetails({
      tabs: [
        ...tabs,
        {
          id: `tab-${Date.now()}`,
          label: nextLabel,
          icon: 'layout',
          hidden: false,
        },
      ],
    })
    setLabel('')
    setAdding(false)
  }

  return (
    <div className="channel-tab-panel">
      <div className="channel-tab-panel__header">
        <div>
          <h3 className="channel-tab-panel__title">Tabs</h3>
          <p className="channel-tab-panel__subtitle">
            Choose which tabs appear at the top of this channel
          </p>
        </div>
        <button
          type="button"
          className="channel-btn channel-btn--secondary"
          onClick={() => setAdding((value) => !value)}
          aria-expanded={adding}
        >
          <Icon name="plus" size={13} />
          <span>Add tab</span>
        </button>
      </div>

      {adding && (
        <form className="channel-form channel-form--inline" onSubmit={addTab}>
          <input
            autoFocus
            value={label}
            placeholder="Tab name"
            onChange={(event) => setLabel(event.target.value)}
          />
          <button
            type="button"
            className="channel-btn channel-btn--ghost"
            onClick={() => {
              setAdding(false)
              setLabel('')
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="channel-btn channel-btn--primary"
            disabled={!label.trim()}
          >
            Add
          </button>
        </form>
      )}

      <ul className="channel-tab-list">
        {tabs.map((tab) => (
          <li key={tab.id} className="channel-tab-row">
            <span className="channel-tab-row__icon">
              <Icon name={tab.icon || 'layout'} size={15} />
            </span>
            <span className="channel-tab-row__info">
              <span className="channel-tab-row__name">{tab.label}</span>
              <span className="channel-tab-row__meta">
                {tab.hidden ? 'Hidden from channel' : 'Visible in channel'}
              </span>
            </span>
            <button
              type="button"
              className={`channel-switch ${tab.hidden ? '' : 'is-on'}`}
              onClick={() => toggleTab(tab.id)}
              aria-pressed={!tab.hidden}
              aria-label={`${tab.hidden ? 'Show' : 'Hide'} ${tab.label} tab`}
            >
              <span />
            </button>
            <button
              type="button"
              className="channel-app__remove"
              onClick={() => removeTab(tab.id)}
              disabled={tab.id === 'messages'}
              aria-label={`Remove ${tab.label} tab`}
            >
              <Icon name="trash" size={13} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
