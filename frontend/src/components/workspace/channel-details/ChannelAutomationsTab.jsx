import { useState } from 'react'
import Icon from '../../icons/Icon'

const TRIGGERS = ['New message posted', 'Member joins the channel', 'Reaction added']
const ACTIONS = ['Send a notification', 'Post a message', 'Add a reaction']

const emptyDraft = () => ({
  name: '',
  trigger: TRIGGERS[0],
  action: ACTIONS[0],
})

/**
 * Automations tab with a list, enable toggles and a frontend-only create form.
 */
export default function ChannelAutomationsTab({ details, onUpdateDetails }) {
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const automations = details.automations || []

  const createAutomation = (event) => {
    event.preventDefault()
    const name = draft.name.trim()
    if (!name) return

    onUpdateDetails({
      automations: [
        ...automations,
        {
          id: `auto-${Date.now()}`,
          name,
          trigger: draft.trigger,
          action: draft.action,
          enabled: true,
        },
      ],
    })
    setDraft(emptyDraft())
    setCreating(false)
  }

  const toggleAutomation = (id) => {
    onUpdateDetails({
      automations: automations.map((automation) =>
        automation.id === id
          ? { ...automation, enabled: !automation.enabled }
          : automation,
      ),
    })
  }

  const removeAutomation = (id) => {
    onUpdateDetails({
      automations: automations.filter((automation) => automation.id !== id),
    })
  }

  return (
    <div className="channel-tab-panel">
      <div className="channel-tab-panel__header">
        <div>
          <h3 className="channel-tab-panel__title">Automations</h3>
          <p className="channel-tab-panel__subtitle">
            Run simple workflows when things happen in this channel
          </p>
        </div>
        <button
          type="button"
          className="channel-btn channel-btn--secondary"
          onClick={() => setCreating((value) => !value)}
          aria-expanded={creating}
        >
          <Icon name="plus" size={13} />
          <span>Create automation</span>
        </button>
      </div>

      {creating && (
        <form className="channel-form" onSubmit={createAutomation}>
          <div className="channel-form__header">
            <span>New automation</span>
            <button
              type="button"
              className="channel-add-members__close"
              onClick={() => {
                setCreating(false)
                setDraft(emptyDraft())
              }}
              aria-label="Cancel new automation"
            >
              <Icon name="x" size={13} />
            </button>
          </div>

          <label className="channel-form__field">
            <span>Name</span>
            <input
              autoFocus
              value={draft.name}
              placeholder="e.g. Standup reminder"
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
            />
          </label>

          <div className="channel-form__grid">
            <label className="channel-form__field">
              <span>Trigger</span>
              <select
                value={draft.trigger}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    trigger: event.target.value,
                  }))
                }
              >
                {TRIGGERS.map((trigger) => (
                  <option key={trigger} value={trigger}>
                    {trigger}
                  </option>
                ))}
              </select>
            </label>

            <label className="channel-form__field">
              <span>Action</span>
              <select
                value={draft.action}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    action: event.target.value,
                  }))
                }
              >
                {ACTIONS.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="channel-form__actions">
            <button
              type="button"
              className="channel-btn channel-btn--ghost"
              onClick={() => {
                setCreating(false)
                setDraft(emptyDraft())
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="channel-btn channel-btn--primary"
              disabled={!draft.name.trim()}
            >
              Create automation
            </button>
          </div>
        </form>
      )}

      {automations.length ? (
        <ul className="channel-automation-list">
          {automations.map((automation) => (
            <li key={automation.id} className="channel-automation">
              <span className="channel-automation__icon">
                <Icon name="bolt" size={15} />
              </span>
              <span className="channel-automation__info">
                <span className="channel-automation__name">
                  {automation.name}
                </span>
                <span className="channel-automation__meta">
                  {automation.trigger} → {automation.action}
                </span>
              </span>
              <button
                type="button"
                className={`channel-switch ${automation.enabled ? 'is-on' : ''}`}
                onClick={() => toggleAutomation(automation.id)}
                aria-pressed={automation.enabled}
                aria-label={`${automation.enabled ? 'Disable' : 'Enable'} ${automation.name}`}
              >
                <span />
              </button>
              <button
                type="button"
                className="channel-app__remove"
                onClick={() => removeAutomation(automation.id)}
                aria-label={`Delete ${automation.name}`}
              >
                <Icon name="trash" size={13} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !creating && (
          <div className="channel-empty-state">
            <span className="channel-empty-state__icon">
              <Icon name="bolt" size={20} />
            </span>
            <h4 className="channel-empty-state__title">No automations yet</h4>
            <p className="channel-empty-state__text">
              Create a workflow to notify people, post messages or react
              automatically.
            </p>
            <button
              type="button"
              className="channel-btn channel-btn--secondary"
              onClick={() => setCreating(true)}
            >
              Create automation
            </button>
          </div>
        )
      )}
    </div>
  )
}
