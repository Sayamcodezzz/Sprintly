import { useState } from 'react'
import Icon from '../../icons/Icon'
import ChannelEditDialog from './ChannelEditDialog'
import ChannelInfoField from './ChannelInfoField'

/**
 * About tab: channel identity, topic, description, creator, leave action,
 * email forwarding teaser and the channel ID.
 */
export default function ChannelAboutTab({
  channel,
  details,
  onRenameChannel,
  onUpdateDetails,
}) {
  const [editing, setEditing] = useState(null)
  const [leaveState, setLeaveState] = useState('idle')
  const [showUpgrade, setShowUpgrade] = useState(false)
  const [copied, setCopied] = useState(false)

  const startEdit = (field) => {
    const configs = {
      name: {
        title: 'Edit channel name',
        value: channel.name,
        multiline: false,
        placeholder: 'channel-name',
      },
      topic: {
        title: 'Edit channel topic',
        value: details.topic,
        multiline: false,
        placeholder: 'What is this channel about?',
      },
      description: {
        title: 'Edit channel description',
        value: details.description,
        multiline: true,
        placeholder: 'Describe this channel',
      },
    }

    setEditing({ field, ...configs[field] })
  }

  const saveEdit = (value) => {
    if (!editing) return
    if (editing.field === 'name') {
      onRenameChannel(value)
    } else {
      onUpdateDetails({ [editing.field]: value })
    }
    setEditing(null)
  }

  const copyChannelId = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(details.channelId)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = details.channelId
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        textarea.remove()
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="channel-tab-panel">
      <ChannelInfoField
        label="Channel name"
        value={channel.name}
        onEdit={() => startEdit('name')}
      >
        {editing?.field === 'name' && (
          <ChannelEditDialog
            title={editing.title}
            value={editing.value}
            placeholder={editing.placeholder}
            onSave={saveEdit}
            onCancel={() => setEditing(null)}
          />
        )}
      </ChannelInfoField>

      <ChannelInfoField
        label="Topic"
        value={details.topic}
        emptyLabel="Add a topic"
        onEdit={() => startEdit('topic')}
      >
        {editing?.field === 'topic' && (
          <ChannelEditDialog
            title={editing.title}
            value={editing.value}
            placeholder={editing.placeholder}
            onSave={saveEdit}
            onCancel={() => setEditing(null)}
          />
        )}
      </ChannelInfoField>

      <ChannelInfoField
        label="Description"
        value={details.description}
        emptyLabel="Add a description"
        onEdit={() => startEdit('description')}
      >
        {editing?.field === 'description' && (
          <ChannelEditDialog
            title={editing.title}
            value={editing.value}
            multiline
            placeholder={editing.placeholder}
            onSave={saveEdit}
            onCancel={() => setEditing(null)}
          />
        )}
      </ChannelInfoField>

      <ChannelInfoField label="Created by">
        <p className="channel-field__value">
          <span className="channel-field__strong">{details.createdBy}</span>
          <span className="channel-field__muted">
            {' '}
            created this channel on {details.createdAt}
          </span>
        </p>
      </ChannelInfoField>

      <ChannelInfoField label="Leave channel" danger>
        {leaveState === 'left' ? (
          <div className="channel-inline-row">
            <span className="channel-field__value">
              You left #{channel.name}.
            </span>
            <button
              type="button"
              className="channel-text-btn"
              onClick={() => setLeaveState('idle')}
            >
              Rejoin
            </button>
          </div>
        ) : leaveState === 'confirm' ? (
          <div className="channel-leave-confirm">
            <p>
              Leave #{channel.name}? You will stop receiving its updates.
            </p>
            <div className="channel-inline-actions">
              <button
                type="button"
                className="channel-btn channel-btn--ghost"
                onClick={() => setLeaveState('idle')}
              >
                Cancel
              </button>
              <button
                type="button"
                className="channel-btn channel-btn--danger"
                onClick={() => setLeaveState('left')}
              >
                Leave channel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="channel-field__danger-action"
            onClick={() => setLeaveState('confirm')}
          >
            <Icon name="log-out" size={14} />
            <span>Leave channel</span>
          </button>
        )}
      </ChannelInfoField>

      <ChannelInfoField
        label={
          <span className="channel-field__label-row">
            Send emails to this channel
            <span className="pro-badge">Pro</span>
          </span>
        }
      >
        <p className="channel-field__value">
          Get an email address that posts incoming emails in this channel.
        </p>
        <button
          type="button"
          className="channel-text-btn"
          onClick={() => setShowUpgrade((value) => !value)}
        >
          See upgrade options
        </button>
        {showUpgrade && (
          <p className="channel-inline-note">
            Email forwarding is part of Sprintly Pro. Upgrade to enable it for
            this channel.
          </p>
        )}
      </ChannelInfoField>

      <ChannelInfoField label="Channel ID">
        <div className="channel-id">
          <code className="channel-id__value">{details.channelId}</code>
          <button
            type="button"
            className="channel-id__copy"
            onClick={copyChannelId}
            aria-label="Copy channel ID"
          >
            <Icon name={copied ? 'check' : 'copy'} size={13} />
          </button>
          {copied && <span className="channel-id__copied">Copied</span>}
        </div>
      </ChannelInfoField>
    </div>
  )
}
