export type TaskStatus = 'To do' | 'Doing' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type UserRole = 'Admin' | 'Editor' | 'Member';

export interface Attachment {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  url: string | null;
  uploadedAt: string;
}

export interface AISummary {
  headline: string;
  bullets: string[];
  generatedAt: string;
}

export interface Task {
  id: string;
  workspaceId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  assignee: string;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
  aiSummary: AISummary | null;
}

export interface ActivityItem {
  id: string;
  workspaceId: string;
  actor: string;
  actorInitials: string;
  action: string;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  avatarInitials: string;
  workspaceId: string;
  status?: 'Active' | 'Suspended';
}

export interface Workspace {
  id: string;
  name: string;
  environment: string;
  aiModel: string;
  maxUploadMb: number;
  retentionDays: number;
}
