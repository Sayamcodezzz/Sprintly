import { useState } from 'react'
import Icon from '../../icons/Icon'

const POSTING_OPTIONS = ['Everyone', 'Admins only', 'Members and admins']
const NOTIFICATION_OPTIONS = ['All new posts', 'Mentions only', 'Nothing']

/**
 * Settings tab: channel visibility, posting, threads, notifications and
 * danger-zone actions (frontend demo only).
 */
export default function ChannelSettingsTab({
  channel,
  details,
  onUpdateDetails,
}) {
  const [dangerNote, setDangerNote] = useState('')
  const settings = details.settings || {}

  const updateSettings = (patch) => {
    onUpdateDetails({ settings: { ...settings, ...patch } })
  }

  return (
    <div className="channel-tab-panel">
      <section className="channel-settings-group">
        <h3 className="channel-settings-group__title">Channel visibility</h3>
        <p className="channel-settings-group__text">
          Private channels are only visible to invited members.
        </p>
        <button
          type="button"
          className="channel-setting-row"
          onClick={() => onUpdateDetails({ isPrivate: !details.isPrivate })}
          aria-pressed={details.isPrivate}
        >
          <span className="channel-setting-row__label">
            <Icon name={details.isPrivate ? 'lock' : 'hash'} size={14} />
            <span>Private channel</span>
          </span>
          <span
            className={`channel-switch ${details.isPrivate ? 'is-on' : ''}`}
            aria-hidden="true"
          >
            <span />
          </span>
        </button>
      </section>

      <section className="channel-settings-group">
        <h3 className="channel-settings-group__title">Posting permissions</h3>
        <p className="channel-settings-group__text">
          Decide who can send messages in #{channel.name}.
        </p>
        <label className="channel-setting-select">
          <span>Who can post</span>
          <select
            value={settings.posting || POSTING_OPTIONS[0]}
            onChange={(event) => updateSettings({ posting: event.target.value })}
          >
            {POSTING_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="channel-settings-group">
        <h3 className="channel-settings-group__title">Threads</h3>
        <p className="channel-settings-group__text">
          Allow replies to messages to stay organized in threads.
        </p>
        <button
          type="button"
          className="channel-setting-row"
          onClick={() =>
            updateSettings({ allowThreads: !settings.allowThreads })
          }
          aria-pressed={Boolean(settings.allowThreads)}
        >
          <span className="channel-setting-row__label">
            <Icon name="message" size={14} />
            <span>Enable threads</span>
          </span>
          <span
            className={`channel-switch ${settings.allowThreads ? 'is-on' : ''}`}
            aria-hidden="true"
          >
            <span />
          </span>
        </button>
      </section>

      <section className="channel-settings-group">
        <h3 className="channel-settings-group__title">Notifications</h3>
        <p className="channel-settings-group__text">
          Choose how this channel notifies you.
        </p>
        <label className="channel-setting-select">
          <span>Notify me</span>
          <select
            value={details.notification}
            onChange={(event) =>
              onUpdateDetails({ notification: event.target.value })
            }
          >
            {NOTIFICATION_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="channel-settings-group channel-settings-group--danger">
        <h3 className="channel-settings-group__title">Danger zone</h3>
        <p className="channel-settings-group__text">
          Archive or delete this channel. These actions are irreversible.
        </p>
        <div className="channel-settings-actions">
          <button
            type="button"
            className="channel-btn channel-btn--ghost"
            onClick={() =>
              setDangerNote('Archive is a frontend demo in this project.')
            }
          >
            Archive channel
          </button>
          <button
            type="button"
            className="channel-btn channel-btn--danger"
            onClick={() =>
              setDangerNote('Delete is a frontend demo in this project.')
            }
          >
            Delete channel
          </button>
        </div>
        {dangerNote && <p className="channel-inline-note">{dangerNote}</p>}
      </section>
    </div>
  )
}
