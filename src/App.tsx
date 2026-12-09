import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckSquare,
  LogOut,
  Paperclip,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
} from 'lucide-react';
import { api, getToken, setToken } from './api';
import { ActivityItem, Task, User, Workspace } from './types';
import { LoginScreen } from './components/LoginScreen';
import { CreateTaskModal } from './components/CreateTaskModal';
import { TaskDetailScreen } from './components/TaskDetailScreen';
import {
  AdminView,
  AnalyticsView,
  SettingsView,
} from './components/SecondaryViews';

type NavTab = 'Tasks' | 'Analytics' | 'Settings' | 'Admin';
type StatusFilter = 'All' | 'To do' | 'Doing' | 'Done';

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const monthIdx = parseInt(parts[1], 10) - 1;
  return `${parts[2]}-${months[monthIdx] || parts[1]}`;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const ROLE_SUMMARY: Record<User['role'], string> = {
  Admin: 'Full access: manage tasks, delete items, workspace settings & team roles',
  Editor: 'Editor access: create, edit & delete tasks/attachments and use AI tools',
  Member: 'Member access: create/update tasks, upload files & use AI (no delete/admin)',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [booting, setBooting] = useState(true);

  const [activeNav, setActiveNav] = useState<NavTab>('Tasks');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const refreshData = useCallback(async () => {
    const [tasksRes, actRes] = await Promise.all([
      api.getTasks(),
      api.getActivity(),
    ]);
    setTasks(tasksRes.tasks);
    setActivities(actRes.activities);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setBooting(false);
      return;
    }
    api
      .me()
      .then((res) => {
        setUser(res.user);
        setWorkspace(res.workspace);
        return refreshData();
      })
      .catch(() => {
        setToken(null);
      })
      .finally(() => setBooting(false));
  }, [refreshData]);

  const handleAuthSuccess = (loggedUser: User, ws: Workspace) => {
    setUser(loggedUser);
    setWorkspace(ws);
    refreshData().catch(() => {});
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setWorkspace(null);
    setSelectedTask(null);
    setShowUserMenu(false);
    setActiveNav('Tasks');
  };

  if (booting) {
    return (
      <div className="auth-center" style={{ minHeight: '100vh' }}>
        <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Loading PulseWorks AI...
        </div>
      </div>
    );
  }

  if (!user || !workspace) {
    return <LoginScreen onSuccess={handleAuthSuccess} />;
  }

  const filteredTasks = tasks.filter((t) => {
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.priority.toLowerCase().includes(q) ||
      t.assignee.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const roleBadgeClass = `role-badge role-${user.role.toLowerCase()}`;
  const todoCount = tasks.filter((t) => t.status === 'To do').length;
  const doingCount = tasks.filter((t) => t.status === 'Doing').length;
  const doneCount = tasks.filter((t) => t.status === 'Done').length;

  return (
    <div className="app-shell">
      {/* SystemBanner */}
      <div className="system-banner">
        <span>
          SystemBanner: <strong>{workspace.name}</strong>
        </span>
        <span className="env-badge">{workspace.environment}</span>
        <span className={roleBadgeClass}>{user.role}</span>
      </div>

      {/* Top Header */}
      <header className="top-header">
        <button
          type="button"
          className="brand-btn"
          onClick={() => {
            setSelectedTask(null);
            setActiveNav('Tasks');
          }}
        >
          <span className="brand-mark">P</span>
          <span>PulseWorks</span>
        </button>

        {!selectedTask && (
          <div className="header-search-wrap">
            <Search size={15} className="header-search-icon" />
            <input
              type="search"
              className="header-search"
              placeholder="Search tasks by title, description, priority, or assignee"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        <div className="header-actions">
          <span className={roleBadgeClass} title={ROLE_SUMMARY[user.role]}>
            {user.role}
          </span>

          <button
            type="button"
            className="icon-box-btn"
            title="Notifications"
            onClick={() => {
              setSelectedTask(null);
              setActiveNav('Tasks');
            }}
          >
            <Bell size={16} />
          </button>

          <button
            type="button"
            className="avatar-btn"
            onClick={() => setShowUserMenu((v) => !v)}
            title={`${user.name} (${user.role})`}
          >
            {user.avatarInitials}
          </button>

          {showUserMenu && (
            <div className="user-menu">
              <div className="user-menu-info">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div className="user-menu-name">{user.name}</div>
                  <span className={roleBadgeClass}>{user.role}</span>
                </div>
                <div className="user-menu-email">{user.email}</div>
                <div className="user-menu-role-desc">{ROLE_SUMMARY[user.role]}</div>
              </div>
              <button
                type="button"
                className="user-menu-item"
                onClick={handleLogout}
              >
                <LogOut size={15} /> Log out
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Body */}
      {selectedTask ? (
        <TaskDetailScreen
          task={selectedTask}
          userRole={user.role}
          onBack={() => {
            setSelectedTask(null);
            refreshData();
          }}
          onUpdated={(updated) => {
            setSelectedTask(updated);
            setTasks((prev) =>
              prev.map((t) => (t.id === updated.id ? updated : t))
            );
            api.getActivity().then((r) => setActivities(r.activities));
          }}
          onDeleted={(deletedId) => {
            setSelectedTask(null);
            setTasks((prev) => prev.filter((t) => t.id !== deletedId));
            api.getActivity().then((r) => setActivities(r.activities));
          }}
        />
      ) : (
        <div
          className={`workspace-body ${
            activeNav !== 'Tasks' ? 'no-activity' : ''
          }`}
        >
          {/* Left Sidebar */}
          <aside className="sidebar">
            <button
              type="button"
              className={`nav-item ${activeNav === 'Tasks' ? 'active' : ''}`}
              onClick={() => setActiveNav('Tasks')}
            >
              <CheckSquare size={15} /> Tasks
            </button>
            <button
              type="button"
              className={`nav-item ${activeNav === 'Analytics' ? 'active' : ''}`}
              onClick={() => setActiveNav('Analytics')}
            >
              <BarChart3 size={15} /> Analytics
            </button>
            <button
              type="button"
              className={`nav-item ${activeNav === 'Settings' ? 'active' : ''}`}
              onClick={() => setActiveNav('Settings')}
            >
              <Settings size={15} /> Settings
            </button>
            <button
              type="button"
              className={`nav-item ${activeNav === 'Admin' ? 'active' : ''}`}
              onClick={() => setActiveNav('Admin')}
            >
              <Shield size={15} /> Admin &amp; RBAC
            </button>

            <div className="sidebar-role-card">
              <div className="sidebar-role-head">
                <span>Your Role</span>
                <span className={roleBadgeClass}>{user.role}</span>
              </div>
              <p className="sidebar-role-text">{ROLE_SUMMARY[user.role]}</p>
            </div>
          </aside>

          {/* Main Content */}
          <main className="main-content">
            {activeNav === 'Tasks' && (
              <>
                <div className="page-header-row">
                  <div>
                    <h1 className="page-title">Tasks</h1>
                    <p className="page-subtitle">
                      Click any task to upload PNG/JPG evidence, generate an AI summary,
                      or ask questions about documents.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowCreateModal(true)}
                  >
                    <Plus size={16} /> New Task
                  </button>
                </div>

                <div className="overview-strip">
                  <span>
                    <strong>{tasks.length}</strong> Total
                  </span>
                  <span>
                    <strong>{todoCount}</strong> To do
                  </span>
                  <span>
                    <strong>{doingCount}</strong> Doing
                  </span>
                  <span>
                    <strong>{doneCount}</strong> Done
                  </span>
                </div>

                <div className="filter-tabs">
                  {(['All', 'To do', 'Doing', 'Done'] as StatusFilter[]).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        className={`filter-tab ${
                          statusFilter === tab ? 'active' : ''
                        }`}
                        onClick={() => setStatusFilter(tab)}
                      >
                        {tab}
                      </button>
                    )
                  )}
                </div>

                {filteredTasks.length === 0 ? (
                  <div
                    style={{
                      padding: 40,
                      textAlign: 'center',
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    No tasks match your filter. Click <strong>+ New Task</strong> to
                    create one.
                  </div>
                ) : (
                  <div className="task-grid">
                    {filteredTasks.map((task) => {
                      const statusClass =
                        task.status === 'Doing'
                          ? 'pill-status-doing'
                          : task.status === 'Done'
                          ? 'pill-status-done'
                          : 'pill-status-todo';

                      const priorityClass =
                        task.priority === 'High' || task.priority === 'Urgent'
                          ? 'pill-priority-high'
                          : task.priority === 'Medium'
                          ? 'pill-priority-medium'
                          : 'pill-priority-low';

                      return (
                        <div
                          key={task.id}
                          className="task-card"
                          onClick={() => setSelectedTask(task)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              setSelectedTask(task);
                            }
                          }}
                        >
                          <h3 className="task-card-title">{task.title}</h3>
                          <div className="pill-row">
                            <span className={`pill ${statusClass}`}>
                              {task.status}
                            </span>
                            <span className={`pill ${priorityClass}`}>
                              {task.priority}
                            </span>
                          </div>
                          <div className="task-card-meta">
                            <span>Due {formatShortDate(task.dueDate)}</span>
                            <span className="task-card-badges">
                              {task.attachments.length > 0 && (
                                <span className="meta-chip" title="Attached documents">
                                  <Paperclip size={11} /> {task.attachments.length}
                                </span>
                              )}
                              {task.aiSummary && (
                                <span className="meta-chip meta-chip-ai" title="AI Summary generated">
                                  <Sparkles size={11} /> AI
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="task-card-assignee">
                            Assigned to {task.assignee}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {activeNav === 'Analytics' && <AnalyticsView tasks={tasks} />}
            {activeNav === 'Settings' && (
              <SettingsView
                workspace={workspace}
                userRole={user.role}
                onUpdated={(ws) => setWorkspace(ws)}
              />
            )}
            {activeNav === 'Admin' && (
              <AdminView currentUserId={user.id} currentUserRole={user.role} />
            )}
          </main>

          {/* Right Activity Feed */}
          {activeNav === 'Tasks' && (
            <aside className="activity-panel">
              <h2 className="activity-title">Activity feed</h2>
              <div className="activity-list">
                {activities.slice(0, 8).map((act) => (
                  <div key={act.id} className="activity-item">
                    <div className="activity-dot">{act.actorInitials}</div>
                    <div>
                      <div className="activity-text">
                        <strong>{act.actor}</strong> {act.action}
                      </div>
                      <div className="activity-time">
                        {formatRelativeTime(act.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}
        </div>
      )}

      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onCreated={(created) => {
            setTasks((prev) => [created, ...prev]);
            setShowCreateModal(false);
            api.getActivity().then((r) => setActivities(r.activities));
          }}
        />
      )}
    </div>
  );
}
