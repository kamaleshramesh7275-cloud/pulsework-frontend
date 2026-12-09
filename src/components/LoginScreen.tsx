import React, { useEffect, useState } from 'react';
import { api, setToken } from '../api';
import { User, Workspace } from '../types';

interface LoginScreenProps {
  onSuccess: (user: User, workspace: Workspace) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slowWait, setSlowWait] = useState(false);
  const [serverState, setServerState] = useState<'waking' | 'ready' | 'offline'>('waking');

  useEffect(() => {
    let active = true;
    api
      .health()
      .then(() => {
        if (active) setServerState('ready');
      })
      .catch(() => {
        if (active) setServerState('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      setSlowWait(false);
      return;
    }
    const timer = setTimeout(() => setSlowWait(true), 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Full name must be at least 2 characters');
        return;
      }
      if (!identifier.trim().includes('@')) {
        setError('Please enter a valid email address');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
    } else if (!identifier.trim() || !password) {
      setError('Please enter your username/email and password');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(identifier.trim(), password);
        setToken(res.token);
        onSuccess(res.user, res.workspace);
      } else {
        const res = await api.register({
          name: name.trim(),
          email: identifier.trim(),
          password,
          workspaceName: workspaceName.trim(),
        });
        setToken(res.token);
        onSuccess(res.user, res.workspace);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillAccount = (loginId: string, pass: string) => {
    setMode('login');
    setIdentifier(loginId);
    setPassword(pass);
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="system-banner">
        <span>
          SystemBanner: <strong>PulseWorks AI</strong> | development
        </span>
        <span
          className={`env-badge ${
            serverState === 'ready'
              ? 'status-ready'
              : serverState === 'offline'
              ? 'status-offline'
              : ''
          }`}
        >
          {serverState === 'ready'
            ? 'api ready'
            : serverState === 'offline'
            ? 'api unreachable'
            : 'connecting api...'}
        </span>
      </div>

      <div className="auth-center">
        <div className="auth-card">
          <h1 className="auth-title">
            {mode === 'login' ? 'PulseWorks AI' : 'Create a workspace'}
          </h1>

          <form onSubmit={handleSubmit} noValidate>
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-name">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    className="form-input"
                    placeholder="Kavya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-ws">
                    Workspace Name
                  </label>
                  <input
                    id="reg-ws"
                    type="text"
                    className="form-input"
                    placeholder="PulseWorks AI"
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                {mode === 'login' ? 'Username or Email' : 'Email'}
              </label>
              <input
                id="auth-email"
                type={mode === 'login' ? 'text' : 'email'}
                className={`form-input ${error ? 'input-error' : ''}`}
                placeholder={
                  mode === 'login' ? 'admin or name@college.edu' : 'name@college.edu'
                }
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError('');
                }}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                className={`form-input ${error ? 'input-error' : ''}`}
                placeholder="••••••••"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                required
              />
              {error && <div className="error-text">{error}</div>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading}
              style={{ marginTop: 8 }}
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Log in'
                : 'Create workspace'}
            </button>

            {slowWait && (
              <div className="cold-start-note">
                Waking up backend server on Render — first request can take up to 30–40
                seconds.
              </div>
            )}
          </form>

          <div className="auth-footer-link">
            {mode === 'login' ? (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                New here? Create a workspace
              </button>
            ) : (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Already have an account? Log in
              </button>
            )}
          </div>

          {mode === 'login' && (
            <div className="demo-rbac-box">
              <div className="demo-rbac-title">Quick Demo Logins (RBAC Roles)</div>
              <div className="demo-role-grid">
                <button
                  type="button"
                  className="demo-role-btn"
                  onClick={() => fillAccount('admin', 'admin123')}
                >
                  <strong>Admin</strong>
                  <span>admin / admin123</span>
                </button>
                <button
                  type="button"
                  className="demo-role-btn"
                  onClick={() => fillAccount('priya@college.edu', 'pulseworks123')}
                >
                  <strong>Editor</strong>
                  <span>priya@college.edu</span>
                </button>
                <button
                  type="button"
                  className="demo-role-btn"
                  onClick={() => fillAccount('arjun@college.edu', 'pulseworks123')}
                >
                  <strong>Member</strong>
                  <span>arjun@college.edu</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
