import { useState } from 'react'
import Icon from '../icons/Icon'
import { MISSING_APIS } from '../../api/tasks'

export default function TaskChecklist({ items = [], onToggle }) {
  const [notice, setNotice] = useState('')
  const completedCount = items.filter((item) => item.completed).length

  const handleToggle = (item) => {
    if (onToggle) {
      onToggle(item)
      return
    }
    setNotice(MISSING_APIS.checklist)
  }

  return (
    <section className="drawer-section">
      <div className="drawer-section__header">
        <h4 className="drawer-section__title">
          Checklist ({completedCount}/{items.length})
        </h4>
      </div>

      {items.length > 0 ? (
        <ul className="task-checklist">
          {items.map((item) => (
            <li key={item.id} className="task-checklist__item">
              <label className="task-checklist__label">
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={() => handleToggle(item)}
                  className="task-checklist__checkbox"
                />
                <span className="task-checklist__box">
                  {item.completed && <Icon name="check" size={11} strokeWidth={3} />}
                </span>
                <span
                  className={`task-checklist__text ${item.completed ? 'is-completed' : ''}`}
                >
                  {item.title}
                </span>
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="drawer-empty-note">{MISSING_APIS.checklist}</p>
      )}

      {notice && <p className="drawer-inline-error">{notice}</p>}
    </section>
  )
}
