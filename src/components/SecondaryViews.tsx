import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Task, User, Workspace } from '../types';

export const AnalyticsView: React.FC<{ tasks: Task[] }> = ({ tasks }) => {
  const total = tasks.length;
  const todo = tasks.filter((t) => t.status === 'To do').length;
  const doing = tasks.filter((t) => t.status === 'Doing').length;
  const done = tasks.filter((t) => t.status === 'Done').length;
  const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

  const highPriority = tasks.filter(
    (t) => t.priority === 'High' || t.priority === 'Urgent'
  ).length;
  const withAttachments = tasks.filter((t) => t.attachments.length > 0).length;

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Analytics</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completion Rate</div>
          <div className="stat-value">{completionRate}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">High / Urgent</div>
          <div className="stat-value">{highPriority}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">With Documents</div>
          <div className="stat-value">{withAttachments}</div>
        </div>
      </div>

      <div className="detail-card">
        <h2 className="section-heading" style={{ marginTop: 0 }}>
          Status Breakdown
        </h2>
        {[
          { label: 'To do', count: todo, color: '#475569' },
          { label: 'Doing', count: doing, color: '#1e40af' },
          { label: 'Done', count: done, color: '#15803d' },
        ].map((row) => {
          const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
          return (
            <div key={row.label} style={{ marginBottom: 14 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                <span>{row.label}</span>
                <span>
                  {row.count} ({pct}%)
                </span>
              </div>
              <div
                style={{
                  height: 10,
                  background: '#e2e8f0',
                  borderRadius: 999,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: row.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SettingsView: React.FC<{
  workspace: Workspace;
  onUpdated: (ws: Workspace) => void;
}> = ({ workspace, onUpdated }) => {
  const [name, setName] = useState(workspace.name);
  const [environment, setEnvironment] = useState(workspace.environment);
  const [aiModel, setAiModel] = useState(workspace.aiModel);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.updateWorkspace({ name, environment, aiModel });
    onUpdated(res.workspace);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div style={{ maxWidth: 560 }}>
      <div className="page-header-row">
        <h1 className="page-title">Settings</h1>
      </div>

      <form onSubmit={handleSave} className="detail-card">
        <div className="form-group">
          <label className="form-label" htmlFor="ws-name">
            Workspace Name
          </label>
          <input
            id="ws-name"
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ws-env">
            Environment Banner
          </label>
          <select
            id="ws-env"
            className="form-select"
            value={environment}
            onChange={(e) => setEnvironment(e.target.value)}
          >
            <option value="development">development</option>
            <option value="staging">staging</option>
            <option value="production">production</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="ws-model">
            AI Summarisation Model
          </label>
          <select
            id="ws-model"
            className="form-select"
            value={aiModel}
            onChange={(e) => setAiModel(e.target.value)}
          >
            <option value="Pulse-4o Mini">Pulse-4o Mini</option>
            <option value="Pulse-4o Pro">Pulse-4o Pro</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn btn-primary">
            Save settings
          </button>
          {saved && (
            <span style={{ fontSize: 13, color: 'var(--success)', fontWeight: 600 }}>
              Settings saved
            </span>
          )}
        </div>
      </form>
    </div>
  );
};

export const AdminView: React.FC = () => {
  const [members, setMembers] = useState<User[]>([]);

  useEffect(() => {
    api.getWorkspace().then((res) => setMembers(res.members));
  }, []);

  const handleRoleChange = async (id: string, role: string) => {
    const res = await api.updateMember(id, { role });
    setMembers((prev) => prev.map((m) => (m.id === id ? res.member : m)));
  };

  return (
    <div>
      <div className="page-header-row">
        <h1 className="page-title">Admin</h1>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td style={{ fontWeight: 600 }}>{m.name}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{m.email}</td>
                <td>
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                    value={m.role}
                    onChange={(e) => handleRoleChange(m.id, e.target.value)}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Editor">Editor</option>
                    <option value="Member">Member</option>
                  </select>
                </td>
                <td>
                  <span className="pill pill-status-done">
                    {m.status || 'Active'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
