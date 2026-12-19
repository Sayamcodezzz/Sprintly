import { useState } from 'react'

/**
 * Horizontal workspace card for workspace selection.
 * Dark theme with purple accent, matches the Sprintly design system.
 * Contains workspace icon/logo, name, description, member count, and enter action.
 */
export default function WorkspaceHorizontalCard({ workspace, onSelect }) {
  const [isHovered, setIsHovered] = useState(false)

  const {
    id,
    name,
    slug,
    description,
    memberCount,
    role,
    joinedAt,
  } = workspace

  return (
    <div
      className={`workspace-card horizontal-card ${isHovered ? 'hovered' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => onSelect()}
    >
      <div className="card-content">
        {/* Workspace icon */}
        <div className="workspace-icon">
          <svg
            viewBox="0 0 24 24"
            className="icon-svg"
            fill={isHovered ? '--purple' : '--text-muted'}
          >
            <path d="M12 2L2 7h5v2H7v5h2v7h5v-2h-5v-7h2zM2 21v5h5v-2H7v-5H2zM7 12h5v7H7v-5zm5-9v2h5v-2h-5zm5 14v-5h2v5h-5z" />
          </svg>
        </div>

        <div className="card-details">
          <span className="workspace-name">{name}</span>
          {description && (
            <p className="workspace-description">{description}</p>
          )}
          {memberCount !== undefined && (
            <p className="workspace-member-count">
              {memberCount} members
            </p>
          )}
        </div>
      </div>

      <div className="card-action">
        <svg
          viewBox="0 0 24 24"
          className="enter-icon"
          fill={isHovered ? '--purple' : '--text-muted'}
        >
          <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
        </svg>
        Enter
      </div>
    </div>
  )
}