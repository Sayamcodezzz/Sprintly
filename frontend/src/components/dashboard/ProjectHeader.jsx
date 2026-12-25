import Icon from '../icons/Icon'

export default function ProjectHeader({
  project,
  workspaceName,
  canCreateProject,
  onCreateProject,
}) {
  const updated = project?.updatedAt || project?.createdAt
  const updatedLabel = updated
    ? `Created ${new Date(updated).toLocaleDateString()}`
    : ''

  return (
    <section className="project-header" aria-labelledby="project-title">
      <div className="project-header__main">
        <span className="project-logo" aria-hidden="true">
          <Icon name="folder" size={38} />
        </span>

        <div className="project-header__info">
          <div className="project-title-row">
            <h1 id="project-title" className="project-title">
              {project?.name || 'No project selected'}
            </h1>
            {project?.status && (
              <span className="live-badge">
                <span className="live-badge__dot" aria-hidden="true" />
                {project.status}
              </span>
            )}
          </div>

          <p className="project-desc">
            {project?.description || (workspaceName
              ? `Create your first project in ${workspaceName}.`
              : 'Select a workspace to create a project.')}
          </p>

          <div className="project-meta">
            {project?.visibility && <span className="meta-item">{project.visibility}</span>}
            {updatedLabel && (
              <span className="meta-item">
                <Icon name="calendar" size={14} />
                {updatedLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="project-header__actions">
        <button
          type="button"
          className="btn btn--sync"
          onClick={onCreateProject}
          disabled={!canCreateProject}
          title={!canCreateProject ? 'Select a workspace first' : 'Create a project'}
        >
          <Icon name="plus" size={15} />
          Create Project
        </button>
      </div>
    </section>
  )
}
