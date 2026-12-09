import React, { useState } from 'react';
import { api } from '../api';
import { Task, TaskPriority, TaskStatus } from '../types';

interface CreateTaskModalProps {
  onClose: () => void;
  onCreated: (task: Task) => void;
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  onClose,
  onCreated,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('To do');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState('2026-12-05');
  const [titleError, setTitleError] = useState('');
  const [saving, setSaving] = useState(false);

  const validateTitle = (val: string) => {
    const len = val.trim().length;
    if (len < 3 || len > 120) {
      return 'Title must be 3-120 characters';
    }
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateTitle(title);
    if (err) {
      setTitleError(err);
      return;
    }
    setSaving(true);
    try {
      const res = await api.createTask({
        title: title.trim(),
        description: description.trim(),
        status,
        priority,
        dueDate,
      });
      onCreated(res.task);
    } catch (err: any) {
      setTitleError(err.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="New Task">
        <h2 className="modal-title">New Task</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="task-title">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              className={`form-input ${titleError ? 'input-error' : ''}`}
              placeholder="e.g. Prepare Q4 report"
              value={title}
              onChange={(e) => {
                const next = e.target.value;
                setTitle(next);
                if (titleError) setTitleError(validateTitle(next));
              }}
              autoFocus
            />
            {titleError && <div className="error-text">{titleError}</div>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-desc">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              className="form-textarea"
              placeholder="Add context, acceptance criteria, or notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="form-row-3">
            <div>
              <label className="form-label" htmlFor="task-status">
                Status
              </label>
              <select
                id="task-status"
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                <option value="To do">To do</option>
                <option value="Doing">Doing</option>
                <option value="Done">Done</option>
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="task-priority">
                Priority
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="task-due">
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                className="form-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
