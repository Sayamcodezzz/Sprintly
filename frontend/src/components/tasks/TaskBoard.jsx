import { useState } from 'react'
import TaskColumn from './TaskColumn'

export const TASK_COLUMNS = [
  { status: 'TODO', title: 'To Do', tone: 'blue', color: '#64748b', icon: 'list' },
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
    status: 'DONE',
    title: 'Completed',
    tone: 'emerald',
    color: '#22c55e',
    icon: 'check',
  },
]

// Match the actual Prisma TaskStatus enum.
function getColumnStatus(taskStatus) {
  return TASK_COLUMNS.some((column) => column.status === taskStatus) ? taskStatus : 'TODO'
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
