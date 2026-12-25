import { useState } from 'react'
import Icon from '../icons/Icon'
import TaskCard from './TaskCard'

export default function TaskColumn({
  column,
  tasks,
  selectedTaskId,
  draggingTaskId,
  onSelectTask,
  onDeleteTask,
  onAddTask,
  onDragStart,
  onDragEnd,
  onDropTask,
}) {
  const [isDragOver, setIsDragOver] = useState(false)

  const handleDragOver = (event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (!isDragOver) {
      setIsDragOver(true)
    }
  }

  const handleDragLeave = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragOver(false)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragOver(false)
    const taskId = event.dataTransfer.getData('text/plain')
    onDropTask(taskId, column.status)
  }

  return (
    <section
      className={`task-column task-column--${column.tone} ${isDragOver ? 'is-drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label={column.title}
    >
      <header className="task-column__header">
        <div className="task-column__heading">
          <span className="task-column__icon">
            <Icon name={column.icon} size={13} strokeWidth={2.5} />
          </span>
          <h2 className="task-column__title">{column.title}</h2>
          <span className="task-column__count">{tasks.length}</span>
        </div>

        <button
          type="button"
          className="task-column__add"
          onClick={() => onAddTask(column.status)}
          aria-label={`Add task to ${column.title}`}
          title={`Add task to ${column.title}`}
        >
          <Icon name="plus" size={16} />
        </button>
      </header>

      <div className="task-column__list">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            columnColor={column.color}
            isSelected={selectedTaskId === task.id}
            isDragging={draggingTaskId === task.id}
            onSelect={onSelectTask}
            onDelete={onDeleteTask}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          />
        ))}

        {tasks.length === 0 && (
          <div className="task-column__empty">
            <p>{isDragOver ? 'Drop task here' : 'No tasks yet'}</p>
            <button
              type="button"
              className="task-column__empty-btn"
              onClick={() => onAddTask(column.status)}
            >
              <Icon name="plus" size={13} />
              Add task
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
