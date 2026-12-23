export type TaskActionState = {
  ok?: boolean;
  error?: string | null;
  taskId?: string;
};

export const initialTaskActionState: TaskActionState = {};
