// PostgREST surfaces `raise exception 'CODE'` as the error message; map stable RPC codes
// to i18n keys in tasks.errors (docs/data-model.md §6). Pure module so it can be unit tested.
const TASK_ERROR_CODES: Array<[needle: string, code: string]> = [
  ["UNAUTHENTICATED", "session_expired"],
  ["NOT_IN_WORKSPACE", "no_workspace"],
  ["TASK_NOT_ACTIVE", "task_not_active"],
  ["TASK_NOT_DELETED", "task_not_deleted"],
  ["INVALID_ASSIGNEE", "invalid_assignee"],
  ["INVALID_INPUT", "invalid_input"],
  ["FORBIDDEN", "forbidden"],
  ["NOT_FOUND", "not_found"],
];

export function mapTaskRpcError(message: string | undefined, fallback = "generic"): string {
  const text = message ?? "";
  for (const [needle, code] of TASK_ERROR_CODES) {
    if (text.includes(needle)) return code;
  }
  return fallback;
}
