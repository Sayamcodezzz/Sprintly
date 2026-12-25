import { useState } from 'react'
import Icon from '../icons/Icon'
import { MISSING_APIS } from '../../api/tasks'

function getInitials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function formatTime(dateValue) {
  if (!dateValue) return ''
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function TaskComments({
  comments = [],
  onAddComment,
  currentUser,
}) {
  const [commentText, setCommentText] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!commentText.trim()) return

    if (onAddComment) {
      onAddComment(commentText.trim())
      setCommentText('')
      setError('')
      return
    }

    setError(MISSING_APIS.comments)
  }

  return (
    <div className="task-comments">
      {comments.length === 0 ? (
        <div className="drawer-empty-state">
          <span className="drawer-empty-state__icon">
            <Icon name="message" size={20} />
          </span>
          <p className="drawer-empty-state__title">Comments API not available yet</p>
          <p className="drawer-empty-state__text">{MISSING_APIS.comments}</p>
        </div>
      ) : (
        <ul className="task-comments__list">
          {comments.map((comment) => {
            const authorName = comment.author?.name || 'User'
            return (
              <li key={comment.id} className="task-comment">
                {comment.author?.avatar ? (
                  <img
                    src={comment.author.avatar}
                    alt={authorName}
                    className="task-comment__avatar-img"
                  />
                ) : (
                  <span className="task-comment__avatar">
                    {getInitials(authorName)}
                  </span>
                )}

                <div className="task-comment__content">
                  <div className="task-comment__header">
                    <strong>{authorName}</strong>
                    <span>{formatTime(comment.createdAt)}</span>
                  </div>
                  <p className="task-comment__text">{comment.content}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {error && <p className="drawer-inline-error">{error}</p>}

      <form className="task-comments__form" onSubmit={handleSubmit}>
        <span className="task-comment__self-avatar">
          {getInitials(currentUser?.name || 'Me')}
        </span>
        <input
          type="text"
          className="task-comments__input"
          placeholder="Add a comment..."
          value={commentText}
          onChange={(event) => {
            setCommentText(event.target.value)
            if (error) setError('')
          }}
        />
        <button
          type="submit"
          className="task-comments__send"
          disabled={!commentText.trim()}
          aria-label="Send comment"
        >
          <Icon name="send" size={14} />
        </button>
      </form>
    </div>
  )
}
