import { useState } from 'react'
import Icon from '../../icons/Icon'

const APP_CATALOG = [
  {
    id: 'github',
    name: 'GitHub',
    description: 'Pull requests, commits and reviews',
    icon: 'github',
  },
  {
    id: 'linear',
    name: 'Linear',
    description: 'Issue updates and project sync',
    icon: 'layout',
  },
  {
    id: 'figma',
    name: 'Figma',
    description: 'Design file previews and comments',
    icon: 'code',
  },
  {
    id: 'zapier',
    name: 'Zapier',
    description: 'Connect Sprintly to thousands of apps',
    icon: 'bolt',
  },
]

/**
 * Agents and apps tab. Connected apps live in channel details state; the
 * catalog is a frontend-only demonstration.
 */
export default function ChannelAgentsTab({ details, onUpdateDetails }) {
  const [browsing, setBrowsing] = useState(false)
  const agents = details.agents || []

  const addApp = (app) => {
    if (agents.some((agent) => agent.id === app.id)) return
    onUpdateDetails({ agents: [...agents, app] })
    setBrowsing(false)
  }

  const removeApp = (id) => {
    onUpdateDetails({ agents: agents.filter((agent) => agent.id !== id) })
  }

  return (
    <div className="channel-tab-panel">
      <div className="channel-tab-panel__header">
        <div>
          <h3 className="channel-tab-panel__title">Agents and apps</h3>
          <p className="channel-tab-panel__subtitle">
            Apps and agents connected to this channel
          </p>
        </div>
        <button
          type="button"
          className="channel-btn channel-btn--secondary"
          onClick={() => setBrowsing((value) => !value)}
          aria-expanded={browsing}
        >
          <Icon name="plus" size={13} />
          <span>Add app</span>
        </button>
      </div>

      {agents.length ? (
        <ul className="channel-app-list">
          {agents.map((agent) => (
            <li key={agent.id} className="channel-app">
              <span className="channel-app__icon">
                <Icon name={agent.icon} size={17} />
              </span>
              <span className="channel-app__info">
                <span className="channel-app__name">{agent.name}</span>
                <span className="channel-app__desc">{agent.description}</span>
              </span>
              <button
                type="button"
                className="channel-app__remove"
                onClick={() => removeApp(agent.id)}
                aria-label={`Remove ${agent.name}`}
              >
                <Icon name="x" size={13} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !browsing && (
          <div className="channel-empty-state">
            <span className="channel-empty-state__icon">
              <Icon name="bot" size={20} />
            </span>
            <h4 className="channel-empty-state__title">
              No agents or apps yet
            </h4>
            <p className="channel-empty-state__text">
              Connect an app to bring updates, previews and agent workflows into
              this channel.
            </p>
            <button
              type="button"
              className="channel-btn channel-btn--secondary"
              onClick={() => setBrowsing(true)}
            >
              Browse apps
            </button>
          </div>
        )
      )}

      {browsing && (
        <div className="channel-catalog">
          <div className="channel-catalog__header">
            <span>App directory</span>
            <button
              type="button"
              className="channel-add-members__close"
              onClick={() => setBrowsing(false)}
              aria-label="Close app directory"
            >
              <Icon name="x" size={13} />
            </button>
          </div>
          <div className="channel-catalog__list">
            {APP_CATALOG.map((app) => {
              const connected = agents.some((agent) => agent.id === app.id)
              return (
                <div key={app.id} className="channel-catalog__item">
                  <span className="channel-app__icon">
                    <Icon name={app.icon} size={16} />
                  </span>
                  <span className="channel-app__info">
                    <span className="channel-app__name">{app.name}</span>
                    <span className="channel-app__desc">{app.description}</span>
                  </span>
                  <button
                    type="button"
                    className="channel-btn channel-btn--tiny"
                    onClick={() => addApp(app)}
                    disabled={connected}
                  >
                    {connected ? 'Added' : 'Add'}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
