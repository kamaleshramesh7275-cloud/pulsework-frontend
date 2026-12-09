import React, { useState } from 'react';
import { api, setToken } from '../api';
import { User, Workspace } from '../types';

interface LoginScreenProps {
  onSuccess: (user: User, workspace: Workspace) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login(email, password);
        setToken(res.token);
        onSuccess(res.user, res.workspace);
      } else {
        const res = await api.register({ name, email, password, workspaceName });
        setToken(res.token);
        onSuccess(res.user, res.workspace);
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setEmail('demo@college.edu');
    setPassword('pulseworks123');
    setError('');
  };

  return (
    <div className="auth-page">
      <div className="system-banner">
        <span>
          SystemBanner: <strong>PulseWorks AI</strong> | development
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
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                className={`form-input ${error ? 'input-error' : ''}`}
                placeholder="name@college.edu"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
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
            <div className="demo-hint">
              <span>
                Demo: <strong>demo@college.edu</strong> / <code>pulseworks123</code>
              </span>
              <button type="button" className="link-btn" onClick={fillDemo}>
                Auto-fill
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
