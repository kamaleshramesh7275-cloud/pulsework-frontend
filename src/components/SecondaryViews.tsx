import React, { useEffect, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { api } from '../api';
import { Task, User, UserRole, Workspace } from '../types';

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
  const withSummaries = tasks.filter((t) => Boolean(t.aiSummary)).length;

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-subtitle">
            Real-time task completion, priority distribution, and AI/document coverage.
          </p>
        </div>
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
          <div className="stat-label">With Documents / AI</div>
          <div className="stat-value">
            {withAttachments} / {withSummaries}
          </div>
        </div>
      </div>

      <div className="detail-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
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
                <div className="bar-label-row">
                  <span>{row.label}</span>
                  <span>
                    {row.count} ({pct}%)
                  </span>
                </div>
                <div className="bar-track">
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

        <div className="detail-card">
          <h2 className="section-heading" style={{ marginTop: 0 }}>
            Priority Breakdown
          </h2>
          {[
            {
              label: 'Urgent',
              count: tasks.filter((t) => t.priority === 'Urgent').length,
              color: '#7f1d1d',
            },
            {
              label: 'High',
              count: tasks.filter((t) => t.priority === 'High').length,
              color: '#991b1b',
            },
            {
              label: 'Medium',
              count: tasks.filter((t) => t.priority === 'Medium').length,
              color: '#b45309',
            },
            {
              label: 'Low',
              count: tasks.filter((t) => t.priority === 'Low').length,
              color: '#64748b',
            },
          ].map((row) => {
            const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
            return (
              <div key={row.label} style={{ marginBottom: 12 }}>
                <div className="bar-label-row">
                  <span>{row.label}</span>
                  <span>
                    {row.count} ({pct}%)
                  </span>
                </div>
                <div className="bar-track">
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
    </div>
  );
};

export const SettingsView: React.FC<{
  workspace: Workspace;
  userRole: UserRole;
  onUpdated: (ws: Workspace) => void;
}> = ({ workspace, userRole, onUpdated }) => {
  const [name, setName] = useState(workspace.name);
  const [environment, setEnvironment] = useState(workspace.environment);
  const [aiModel, setAiModel] = useState(workspace.aiModel);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const isAdmin = userRole === 'Admin';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.updateWorkspace({ name, environment, aiModel });
      onUpdated(res.workspace);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err: any) {
      setError(err.message || 'Only Admins can update workspace settings');
    }
  };

  return (
    <div style={{ maxWidth: 580 }}>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Configure workspace branding, environment banner, and AI defaults.
          </p>
        </div>
      </div>

      {!isAdmin && (
        <div className="rbac-banner rbac-banner-warn" style={{ marginBottom: 16 }}>
          <Lock size={14} /> Read-only ({userRole} role): Only <strong>Admin</strong>{' '}
          users can modify workspace settings.
        </div>
      )}

      <form onSubmit={handleSave} className="detail-card">
        <div className="form-group">
          <label className="form-label" htmlFor="ws-name">
            Workspace Name
          </label>
          <input
            id="ws-name"
            className="form-input"
            value={name}
            disabled={!isAdmin}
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
            disabled={!isAdmin}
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
            disabled={!isAdmin}
            onChange={(e) => setAiModel(e.target.value)}
          >
            <option value="Pulse-4o Mini">Pulse-4o Mini</option>
            <option value="Pulse-4o Pro">Pulse-4o Pro</option>
          </select>
        </div>

        <div className="settings-meta-row">
          <span>Max attachment size: {workspace.maxUploadMb} MB (PNG/JPG)</span>
          <span>Audit retention: {workspace.retentionDays} days</span>
        </div>

        {error && <div className="error-text" style={{ marginBottom: 10 }}>{error}</div>}

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="btn btn-primary" disabled={!isAdmin}>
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

const RBAC_ROWS = [
  { capability: 'View tasks, activity feed & analytics', admin: true, editor: true, member: true },
  { capability: 'Create & edit tasks, upload PNG/JPG, run AI Summary/Ask', admin: true, editor: true, member: true },
  { capability: 'Delete tasks & remove attachments', admin: true, editor: true, member: false },
  { capability: 'Edit workspace settings & AI model', admin: true, editor: false, member: false },
  { capability: 'Manage member roles & suspend accounts', admin: true, editor: false, member: false },
];

export const AdminView: React.FC<{
  currentUserId: string;
  currentUserRole: UserRole;
}> = ({ currentUserId, currentUserRole }) => {
  const [members, setMembers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const isAdmin = currentUserRole === 'Admin';

  useEffect(() => {
    api
      .getWorkspace()
      .then((res) => setMembers(res.members))
      .catch((err) => setError(err.message || 'Failed to load workspace members'));
  }, []);

  const handleMemberUpdate = async (
    id: string,
    payload: { role?: UserRole; status?: 'Active' | 'Suspended' }
  ) => {
    setError('');
    try {
      const res = await api.updateMember(id, payload);
      setMembers((prev) => prev.map((m) => (m.id === id ? res.member : m)));
    } catch (err: any) {
      setError(err.message || 'Only Admins can update member access');
    }
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Admin &amp; RBAC</h1>
          <p className="page-subtitle">
            Role-Based Access Control (RBAC) matrix and workspace member management.
          </p>
        </div>
        <span className={`role-badge role-${currentUserRole.toLowerCase()}`}>
          Signed in as {currentUserRole}
        </span>
      </div>

      {!isAdmin && (
        <div className="rbac-banner rbac-banner-warn" style={{ marginBottom: 16 }}>
          <Lock size={14} /> Read-only ({currentUserRole} role): Only{' '}
          <strong>Admin</strong> users can change member roles or suspend accounts.
        </div>
      )}

      {error && (
        <div className="rbac-banner rbac-banner-warn" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* RBAC Matrix */}
      <div className="table-card" style={{ marginBottom: 24 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>RBAC Capability</th>
              <th style={{ textAlign: 'center' }}>Admin</th>
              <th style={{ textAlign: 'center' }}>Editor</th>
              <th style={{ textAlign: 'center' }}>Member</th>
            </tr>
          </thead>
          <tbody>
            {RBAC_ROWS.map((row) => (
              <tr key={row.capability}>
                <td style={{ fontWeight: 500 }}>{row.capability}</td>
                {[row.admin, row.editor, row.member].map((allowed, idx) => (
                  <td key={idx} style={{ textAlign: 'center' }}>
                    {allowed ? (
                      <span className="rbac-yes" title="Allowed">
                        <Check size={14} />
                      </span>
                    ) : (
                      <span className="rbac-no" title="Restricted (403 Forbidden)">
                        <X size={14} />
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Team Members */}
      <h2 className="section-heading" style={{ marginTop: 0 }}>
        Workspace Members ({members.length})
      </h2>
      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Username / Email</th>
              <th>Role</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const isSelf = m.id === currentUserId;
              return (
                <tr key={m.id}>
                  <td style={{ fontWeight: 600 }}>
                    {m.name}{' '}
                    {isSelf && <span className="you-chip">You</span>}
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {m.username ? <strong>{m.username}</strong> : null}
                    {m.username ? ' · ' : ''}
                    {m.email}
                  </td>
                  <td>
                    <select
                      className="form-select"
                      style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                      value={m.role}
                      disabled={!isAdmin || isSelf}
                      onChange={(e) =>
                        handleMemberUpdate(m.id, { role: e.target.value as UserRole })
                      }
                    >
                      <option value="Admin">Admin</option>
                      <option value="Editor">Editor</option>
                      <option value="Member">Member</option>
                    </select>
                  </td>
                  <td>
                    <select
                      className="form-select"
                      style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                      value={m.status || 'Active'}
                      disabled={!isAdmin || isSelf}
                      onChange={(e) =>
                        handleMemberUpdate(m.id, {
                          status: e.target.value as 'Active' | 'Suspended',
                        })
                      }
                    >
                      <option value="Active">Active</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
