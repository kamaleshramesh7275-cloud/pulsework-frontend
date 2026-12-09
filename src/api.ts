const TOKEN_KEY = 'pulseworks_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function apiUrl(path: string): string {
  if (!path) return API_BASE;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(apiUrl(path), { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: any; workspace: any }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: {
    name: string;
    email: string;
    password: string;
    workspaceName: string;
  }) =>
    request<{ token: string; user: any; workspace: any }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: any; workspace: any }>('/api/auth/me'),

  getTasks: (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ tasks: any[] }>(`/api/tasks${suffix}`);
  },

  getTask: (id: string) => request<{ task: any }>(`/api/tasks/${id}`),

  createTask: (payload: {
    title: string;
    description: string;
    status: string;
    priority: string;
    dueDate: string;
  }) =>
    request<{ task: any }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTask: (id: string, payload: Record<string, any>) =>
    request<{ task: any }>(`/api/tasks/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteTask: (id: string) =>
    request<{ ok: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' }),

  uploadAttachment: (taskId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ attachment: any; task: any }>(`/api/tasks/${taskId}/attachments`, {
      method: 'POST',
      body: formData,
    });
  },

  deleteAttachment: (taskId: string, attId: string) =>
    request<{ ok: boolean; task: any }>(`/api/tasks/${taskId}/attachments/${attId}`, {
      method: 'DELETE',
    }),

  summariseTask: (taskId: string) =>
    request<{ summary: any }>(`/api/tasks/${taskId}/summarise`, {
      method: 'POST',
    }),

  askTask: (taskId: string, question: string) =>
    request<{ answer: string; sources: string }>(`/api/tasks/${taskId}/ask`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  getActivity: () => request<{ activities: any[] }>('/api/activity'),

  getWorkspace: () => request<{ workspace: any; members: any[] }>('/api/workspace'),

  updateWorkspace: (payload: Record<string, any>) =>
    request<{ workspace: any }>('/api/workspace', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateMember: (id: string, payload: { role?: string; status?: string }) =>
    request<{ member: any }>(`/api/admin/members/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
