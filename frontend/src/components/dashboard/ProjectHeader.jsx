import Icon from '../icons/Icon'

export default function ProjectHeader({ project }) {
  return (
    <section className="project-header" aria-labelledby="project-title">
      <div className="project-header__main">
        <span className="project-logo" aria-hidden="true">
          <Icon name="github" size={38} />
        </span>

        <div className="project-header__info">
          <div className="project-title-row">
            <h1 id="project-title" className="project-title">
              {project.name}
            </h1>
            <span className="live-badge">
              <span className="live-badge__dot" aria-hidden="true" />
              {project.status}
            </span>
          </div>

          <p className="project-desc">{project.description}</p>

          <div className="project-meta">
            <a
              className="meta-item meta-link"
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="github" size={14} />
              <span>{project.repoLabel}</span>
              <Icon name="external-link" size={12} />
            </a>

            <button type="button" className="meta-item branch-pill">
              <Icon name="git-branch" size={14} />
              <span>{project.branch}</span>
              <Icon name="chevron-down" size={13} />
            </button>

            <span className="meta-item">
              <Icon name="calendar" size={14} />
              {project.updated}
            </span>
          </div>
        </div>
      </div>

      <div className="project-header__actions">
        <button type="button" className="btn btn--sync">
          <Icon name="sync" size={15} />
          Sync Repository
        </button>
        <button type="button" className="icon-btn" aria-label="Project options">
          <Icon name="more-horizontal" size={18} />
        </button>
      </div>
    </section>
  )
}
