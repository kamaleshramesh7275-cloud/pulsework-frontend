import React, { useRef, useState } from 'react';
import { ArrowLeft, Lock, Sparkles, Trash2, UploadCloud, X } from 'lucide-react';
import { api, apiUrl } from '../api';
import { Task, TaskPriority, TaskStatus, UserRole } from '../types';

interface TaskDetailScreenProps {
  task: Task;
  userRole: UserRole;
  onBack: () => void;
  onUpdated: (task: Task) => void;
  onDeleted: (taskId: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

const SAMPLE_PROMPTS = [
  'When is this due?',
  'What files are attached?',
  'What are the key metrics?',
];

export const TaskDetailScreen: React.FC<TaskDetailScreenProps> = ({
  task,
  userRole,
  onBack,
  onUpdated,
  onDeleted,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [actionError, setActionError] = useState('');

  const [summarising, setSummarising] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaResult, setQaResult] = useState<{ answer: string; sources: string } | null>(
    null
  );
  const [qaError, setQaError] = useState('');

  const canDelete = userRole === 'Admin' || userRole === 'Editor';

  const handleStatusChange = async (status: TaskStatus) => {
    setActionError('');
    try {
      const res = await api.updateTask(task.id, { status });
      onUpdated(res.task);
    } catch (err: any) {
      setActionError(err.message || 'Failed to update status');
    }
  };

  const handlePriorityChange = async (priority: TaskPriority) => {
    setActionError('');
    try {
      const res = await api.updateTask(task.id, { priority });
      onUpdated(res.task);
    } catch (err: any) {
      setActionError(err.message || 'Failed to update priority');
    }
  };

  const handleDeleteTask = async () => {
    setActionError('');
    try {
      await api.deleteTask(task.id);
      onDeleted(task.id);
    } catch (err: any) {
      setActionError(err.message || 'Only Editor or Admin can delete tasks');
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError('');
    const file = files[0];
    const allowed = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!allowed.includes(file.type)) {
      setUploadError('Only PNG / JPG files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File exceeds the 5 MB maximum limit.');
      return;
    }

    setUploading(true);
    try {
      const res = await api.uploadAttachment(task.id, file);
      onUpdated(res.task);
    } catch (err: any) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = async (attId: string) => {
    setUploadError('');
    try {
      const res = await api.deleteAttachment(task.id, attId);
      onUpdated(res.task);
    } catch (err: any) {
      setUploadError(err.message || 'Only Editor or Admin can remove attachments');
    }
  };

  const handleSummarise = async () => {
    setActionError('');
    setSummarising(true);
    try {
      const res = await api.summariseTask(task.id);
      onUpdated({ ...task, aiSummary: res.summary });
    } catch (err: any) {
      setActionError(err.message || 'Failed to generate AI summary');
    } finally {
      setSummarising(false);
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    setQaError('');
    try {
      const res = await api.askTask(task.id, question.trim());
      setQaResult(res);
    } catch (err: any) {
      setQaError(err.message || 'Failed to get answer');
    } finally {
      setAsking(false);
    }
  };

  const statusPillClass =
    task.status === 'Doing'
      ? 'pill-status-doing'
      : task.status === 'Done'
      ? 'pill-status-done'
      : 'pill-status-todo';

  const priorityPillClass =
    task.priority === 'High' || task.priority === 'Urgent'
      ? 'pill-priority-high'
      : task.priority === 'Medium'
      ? 'pill-priority-medium'
      : 'pill-priority-low';

  return (
    <div className="detail-container">
      <button type="button" className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> Back to Tasks
      </button>

      {actionError && (
        <div className="rbac-banner rbac-banner-warn" style={{ marginBottom: 16 }}>
          {actionError}
        </div>
      )}

      <div className="detail-grid">
        {/* Left column: Task info + Attachments */}
        <div className="detail-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
            }}
          >
            <h1 className="detail-title">{task.title}</h1>
            <button
              type="button"
              className="btn btn-danger-ghost"
              onClick={handleDeleteTask}
              disabled={!canDelete}
              title={
                canDelete
                  ? 'Delete task'
                  : 'RBAC: Only Editor or Admin roles can delete tasks'
              }
            >
              {canDelete ? <Trash2 size={16} /> : <Lock size={15} />}
            </button>
          </div>

          <div className="pill-row" style={{ marginBottom: 8 }}>
            <span className={`pill ${statusPillClass}`}>{task.status}</span>
            <span className={`pill ${priorityPillClass}`}>{task.priority}</span>
            <span className="task-card-due">Due {task.dueDate}</span>
            <span className="task-card-due">· Assignee: {task.assignee}</span>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 12,
              marginTop: 12,
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Status:{' '}
              <select
                className="form-select"
                style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
              >
                <option value="To do">To do</option>
                <option value="Doing">Doing</option>
                <option value="Done">Done</option>
              </select>
            </label>

            <label style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Priority:{' '}
              <select
                className="form-select"
                style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                value={task.priority}
                onChange={(e) => handlePriorityChange(e.target.value as TaskPriority)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </label>

            {!canDelete && (
              <span className="rbac-inline-note">
                <Lock size={12} /> Member role: delete restricted to Editor/Admin
              </span>
            )}
          </div>

          <div className="detail-desc-box">
            {task.description || 'No description provided for this task.'}
          </div>

          <h2 className="section-heading">Attachments ({task.attachments.length})</h2>

          <div className="attachment-list">
            {task.attachments.map((att) => (
              <div key={att.id} className="attachment-row">
                <div className="attachment-meta">
                  {att.url && (
                    <img
                      src={apiUrl(att.url)}
                      alt={att.name}
                      className="attachment-thumb"
                    />
                  )}
                  {att.url ? (
                    <a
                      href={apiUrl(att.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="attachment-name"
                    >
                      {att.name}
                    </a>
                  ) : (
                    <span className="attachment-name">{att.name}</span>
                  )}
                  <span className="attachment-size">{formatBytes(att.sizeBytes)}</span>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(att.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--danger)',
                      cursor: 'pointer',
                      padding: 4,
                      display: 'inline-flex',
                    }}
                    aria-label={`Remove ${att.name}`}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              style={{ display: 'none' }}
              onChange={(e) => handleFiles(e.target.files)}
            />
            <UploadCloud size={22} style={{ marginBottom: 6 }} />
            <div>
              {uploading ? 'Uploading...' : 'Drop PNG / JPG here (max 5 MB)'}
            </div>
          </div>
          {uploadError && <div className="error-text">{uploadError}</div>}
        </div>

        {/* Right column: AI Summary & Ask your documents */}
        <div>
          <div className="ai-card">
            <h2 className="ai-card-title">
              <Sparkles size={17} color="#6d28d9" /> AI summary
            </h2>
            <p className="ai-card-subtitle">
              Extracts a quick executive brief from task metadata, description, and
              uploaded attachments.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSummarise}
              disabled={summarising}
            >
              {summarising ? 'Summarising...' : 'Summarise'}
            </button>

            {task.aiSummary && (
              <div className="ai-output-box">
                <div style={{ fontWeight: 700, marginBottom: 8 }}>
                  {task.aiSummary.headline}
                </div>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {task.aiSummary.bullets.map((b, idx) => (
                    <li key={idx} style={{ marginBottom: 4 }}>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="ai-card">
            <h2 className="ai-card-title">Ask your documents</h2>
            <p className="ai-card-subtitle">
              Query deadlines, attached files, or task metrics with source citations.
            </p>
            <div className="prompt-chip-row">
              {SAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="prompt-chip"
                  onClick={() => setQuestion(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form onSubmit={handleAsk} className="ask-row">
              <input
                type="text"
                className="form-input"
                placeholder="Ask a question about this task..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={asking}>
                {asking ? '...' : 'Ask'}
              </button>
            </form>
            {qaError && <div className="error-text">{qaError}</div>}

            {qaResult ? (
              <div className="ai-output-box">
                <div>{qaResult.answer}</div>
                <div className="sources-line">Sources: {qaResult.sources}</div>
              </div>
            ) : (
              <div className="sources-line">
                Sources:{' '}
                {task.attachments.length > 0
                  ? task.attachments.map((a, i) => `${a.name}, p.${i + 1}`).join(' · ')
                  : `Task brief (${task.title})`}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
