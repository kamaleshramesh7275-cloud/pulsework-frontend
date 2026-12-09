import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  CheckSquare,
  LogOut,
  Plus,
  Search,
  Settings,
  Shield,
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
    refreshData();
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setWorkspace(null);
    setSelectedTask(null);
    setShowUserMenu(false);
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
      t.priority.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="app-shell">
      {/* SystemBanner */}
      <div className="system-banner">
        <span>
          SystemBanner: <strong>{workspace.name}</strong>
        </span>
        <span className="env-badge">{workspace.environment}</span>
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
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}

        <div className="header-actions">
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
            title={user.name}
          >
            {user.avatarInitials}
          </button>

          {showUserMenu && (
            <div className="user-menu">
              <div className="user-menu-info">
                <div className="user-menu-name">{user.name}</div>
                <div className="user-menu-email">{user.email}</div>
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

      {/* Main Body: either Task Detail (SCR-05) or Dashboard Shell (SCR-03) */}
      {selectedTask ? (
        <TaskDetailScreen
          task={selectedTask}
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
              <Shield size={15} /> Admin
            </button>
          </aside>

          {/* Main Content */}
          <main className="main-content">
            {activeNav === 'Tasks' && (
              <>
                <div className="page-header-row">
                  <h1 className="page-title">Tasks</h1>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowCreateModal(true)}
                  >
                    <Plus size={16} /> New Task
                  </button>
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
                          <div className="task-card-due">
                            Due {formatShortDate(task.dueDate)}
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
                onUpdated={(ws) => setWorkspace(ws)}
              />
            )}
            {activeNav === 'Admin' && <AdminView />}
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
