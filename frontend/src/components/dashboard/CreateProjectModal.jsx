// Compatibility wrapper: both entry points use the same project creation form.
import CreateProjectForm from '../projects/CreateProjectModal'
import { createProject } from '../../api/tasks'

export default function CreateProjectModal({ workspaceId, onClose, onCreated }) {
  return (
    <CreateProjectForm isOpen workspaceId={workspaceId} onClose={onClose}
      onCreateProject={async (payload) => {
        const response = await createProject(workspaceId, payload)
        onCreated(response.data)
      }} />
  )
}
