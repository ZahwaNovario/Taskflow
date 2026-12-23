import type { TaskPriority, TaskStatus } from "@/lib/validation/tasks";

export type TaskMemberOption = { userId: string; displayName: string };

export type TaskCardData = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assigneeName: string | null;
  dueDate: string | null;
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
};

export type TaskActivityAction =
  | "task_created"
  | "task_updated"
  | "status_changed"
  | "assignee_changed"
  | "task_deleted"
  | "task_restored";

export type TaskActivity = {
  id: number;
  actorId: string;
  actorName: string;
  action: TaskActivityAction;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type TaskDetail = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  dueDate: string | null;
  createdByName: string;
  deleted: boolean;
};

export type TaskPermissions = {
  canEdit: boolean;
  canSetAssignee: boolean;
  canDelete: boolean;
  isOwner: boolean;
};

export type TaskDetailPayload = {
  task: TaskDetail;
  members: TaskMemberOption[];
  activities: TaskActivity[];
  permissions: TaskPermissions;
};

export type TaskQuickCounts = {
  assigned: number;
  created: number;
  overdue: number;
  today: number;
  totalActive: number;
};

export type TaskColumnData = { tasks: TaskCardData[]; count: number };

export type TaskBoardData = {
  todo: TaskColumnData;
  in_progress: TaskColumnData;
  done: TaskColumnData;
};
