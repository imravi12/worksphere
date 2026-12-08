//USER TYPES

export interface User {
  id: string;
  name: string;
  email: string;
}

//  PROJECT TYPES

export type ProjectStatus =
  | "planning"
  | "active"
  | "completed";

export interface Project {
  _id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  progress?: number;
  dueDate?: string;
}


//   TASK TYPES

export type TaskStatus =
  | "todo"
  | "in-progress"
  | "done";

export type TaskPriority =
  | "low"
  | "medium"
  | "high";

export interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  projectId?: string;
  dueDate?: string;
}


//   DASHBOARD TYPES

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalTasks: number;
}
// ACTIVITY TYPES

export interface ActivityUser {
  _id: string;
  name: string;
  email: string;
}

export interface ActivityProject {
  _id: string;
  name: string;
}

export interface ActivityTask {
  _id: string;
  title: string;
}

export interface ActivityItem {
  _id: string;
  action: string;
  description: string;
  createdAt: string;

  actor?: ActivityUser | null;
  targetUser?: ActivityUser | null;
  project?: ActivityProject | null;
  task?: ActivityTask | null;
}
