import { useState } from 'react'
import TaskColumn from './TaskColumn'

export const TASK_COLUMNS = [
  {
    status: 'IN_PROGRESS',
    title: 'In Progress',
    tone: 'blue',
    color: '#3b82f6',
    icon: 'check',
  },
  {
    status: 'HOLD',
    title: 'On Hold',
    tone: 'amber',
    color: '#f59e0b',
    icon: 'clock',
  },
  {
    status: 'IN_REVIEW',
    title: 'In Review',
    tone: 'green',
    color: '#22c55e',
    icon: 'check',
  },
  {
    status: 'DONE',
    title: 'Completed',
    tone: 'emerald',
    color: '#22c55e',
    icon: 'check',
  },
]

// Maps backend task statuses to the 4 visible Kanban columns.
// Newly created tasks default to TODO in the backend, so we show them
// inside In Progress with a "To Do" badge so nothing is hidden.
function getColumnStatus(taskStatus) {
  if (taskStatus === 'TODO') return 'IN_PROGRESS'
  if (taskStatus === 'HOLD') return 'HOLD'
  if (taskStatus === 'IN_REVIEW') return 'IN_REVIEW'
  if (taskStatus === 'DONE') return 'DONE'
  return 'IN_PROGRESS'
}

export default function TaskBoard({
  tasks,
  selectedTaskId,
  onSelectTask,
  onDeleteTask,
  onMoveTask,
  onAddTask,
}) {
  const [draggingTaskId, setDraggingTaskId] = useState(null)

  const handleDragStart = (event, task) => {
    setDraggingTaskId(task.id)
    event.dataTransfer.setData('text/plain', task.id)
    event.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggingTaskId(null)
  }

  const handleDropTask = (taskId, targetStatus) => {
    setDraggingTaskId(null)
    if (!taskId) return
    onMoveTask(taskId, targetStatus)
  }

  return (
    <div className="task-board">
      {TASK_COLUMNS.map((column) => {
        const columnTasks = tasks.filter(
          (task) => getColumnStatus(task.status) === column.status,
        )

        return (
          <TaskColumn
            key={column.status}
            column={column}
            tasks={columnTasks}
            selectedTaskId={selectedTaskId}
            draggingTaskId={draggingTaskId}
            onSelectTask={onSelectTask}
            onDeleteTask={onDeleteTask}
            onAddTask={onAddTask}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDropTask={handleDropTask}
          />
        )
      })}
    </div>
  )
}
