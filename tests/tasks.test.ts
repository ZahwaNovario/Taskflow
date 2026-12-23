import { describe, expect, it } from "vitest";

import {
  isDateOnly,
  readTaskForm,
  taskFormErrorKey,
  taskFormSchema,
} from "@/lib/validation/tasks";
import { mapTaskRpcError } from "@/lib/tasks/errors";
import { formatDate, formatList, formatRelative } from "@/lib/format";

const base = {
  title: "Draft the launch note",
  description: "",
  status: "todo",
  priority: "medium",
  assigneeId: null,
  dueDate: null,
};

describe("task validation (mirrors docs/data-model.md §4.5)", () => {
  it("trims the title and accepts a complete task", () => {
    const parsed = taskFormSchema.safeParse({
      ...base,
      title: "  Ship the homepage  ",
      status: "in_progress",
      priority: "high",
      assigneeId: "6f1c2d3e-4b5a-4c6d-8e7f-0123456789ab",
      dueDate: "2026-12-31",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.title).toBe("Ship the homepage");
      expect(parsed.data.assigneeId).toBe("6f1c2d3e-4b5a-4c6d-8e7f-0123456789ab");
      expect(parsed.data.dueDate).toBe("2026-12-31");
    }
  });

  it("rejects blank titles, titles over 120 chars and descriptions over 5000 chars", () => {
    expect(taskFormSchema.safeParse({ ...base, title: "   " }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...base, title: "x".repeat(120) }).success).toBe(true);
    expect(taskFormSchema.safeParse({ ...base, title: "x".repeat(121) }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...base, description: "x".repeat(5000) }).success).toBe(true);
    expect(taskFormSchema.safeParse({ ...base, description: "x".repeat(5001) }).success).toBe(false);
  });

  it("only accepts known status and priority values", () => {
    for (const status of ["todo", "in_progress", "done"]) {
      expect(taskFormSchema.safeParse({ ...base, status }).success).toBe(true);
    }
    for (const priority of ["low", "medium", "high"]) {
      expect(taskFormSchema.safeParse({ ...base, priority }).success).toBe(true);
    }
    expect(taskFormSchema.safeParse({ ...base, status: "blocked" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...base, priority: "urgent" }).success).toBe(false);
  });

  it("validates due dates as real calendar days", () => {
    expect(isDateOnly("2026-12-31")).toBe(true);
    expect(isDateOnly("2028-02-29")).toBe(true); // leap year
    expect(isDateOnly("2026-02-29")).toBe(false);
    expect(isDateOnly("2026-13-01")).toBe(false);
    expect(isDateOnly("2026-1-1")).toBe(false);
    expect(isDateOnly("2026-12-31T10:00:00Z")).toBe(false);
    expect(taskFormSchema.safeParse({ ...base, dueDate: "2026-02-31" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...base, dueDate: "2026-12-31" }).success).toBe(true);
  });

  it("validates assignee ids as UUIDs or null", () => {
    expect(taskFormSchema.safeParse({ ...base, assigneeId: "not-a-uuid" }).success).toBe(false);
    expect(taskFormSchema.safeParse({ ...base, assigneeId: null }).success).toBe(true);
  });

  it("reads FormData and maps empty strings to null", () => {
    const form = new FormData();
    form.set("title", "From a form");
    form.set("description", "Details");
    form.set("status", "done");
    form.set("priority", "low");
    form.set("assigneeId", "");
    form.set("dueDate", "");
    const parsed = taskFormSchema.safeParse(readTaskForm(form));
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.assigneeId).toBeNull();
      expect(parsed.data.dueDate).toBeNull();
      expect(parsed.data.title).toBe("From a form");
    }
  });

  it("maps the first invalid field to a stable error key", () => {
    expect(taskFormErrorKey([{ path: ["title"] }])).toBe("invalid_title");
    expect(taskFormErrorKey([{ path: ["description"] }])).toBe("invalid_description");
    expect(taskFormErrorKey([{ path: ["dueDate"] }])).toBe("invalid_due_date");
    expect(taskFormErrorKey([{ path: ["assigneeId"] }])).toBe("invalid_assignee");
    expect(taskFormErrorKey([{ path: ["status"] }])).toBe("invalid_input");
    expect(taskFormErrorKey([])).toBe("invalid_input");
  });
});

describe("task RPC error mapping", () => {
  it("maps stable database error codes to i18n keys", () => {
    expect(mapTaskRpcError("FORBIDDEN")).toBe("forbidden");
    expect(mapTaskRpcError("NOT_FOUND")).toBe("not_found");
    expect(mapTaskRpcError("TASK_NOT_ACTIVE")).toBe("task_not_active");
    expect(mapTaskRpcError("TASK_NOT_DELETED")).toBe("task_not_deleted");
    expect(mapTaskRpcError("INVALID_ASSIGNEE")).toBe("invalid_assignee");
    expect(mapTaskRpcError("INVALID_INPUT")).toBe("invalid_input");
    expect(mapTaskRpcError("NOT_IN_WORKSPACE")).toBe("no_workspace");
    expect(mapTaskRpcError("UNAUTHENTICATED")).toBe("session_expired");
  });

  it("falls back to generic for unknown or empty messages", () => {
    expect(mapTaskRpcError("something unexpected")).toBe("generic");
    expect(mapTaskRpcError(undefined)).toBe("generic");
    expect(mapTaskRpcError("something", "network")).toBe("network");
  });
});

describe("formatting helpers", () => {
  it("formats date-only strings as calendar days without timezone drift", () => {
    expect(formatDate("2026-12-31", "en", { weekday: "short", day: "numeric", month: "short" })).toMatch(/^Thu,? 31 Dec$/);
    expect(formatDate("2026-12-31", "id", { weekday: "short", day: "numeric", month: "short" })).toMatch(/^Kam, 31 Des$/);
  });

  it("joins activity phrases with the locale conjunction", () => {
    expect(formatList(["A", "B"], "en")).toBe("A and B");
    expect(formatList(["A", "B"], "id")).toBe("A dan B");
  });

  it("formats recent timestamps relatively for the Trash page", () => {
    const now = new Date("2026-12-23T12:00:00Z");
    const hoursAgo = new Date(now.getTime() - 2 * 3_600_000).toISOString();
    expect(formatRelative(hoursAgo, "en", now)).toBe("2 hours ago");
    expect(formatRelative(hoursAgo, "id", now)).toBe("2 jam yang lalu");
    const yesterday = new Date(now.getTime() - 24 * 3_600_000).toISOString();
    expect(formatRelative(yesterday, "en", now)).toBe("yesterday");
    expect(formatRelative(yesterday, "id", now)).toBe("kemarin");
    const longAgo = "2026-11-01T08:00:00Z";
    expect(formatRelative(longAgo, "en", now)).toBe("1 Nov 2026");
  });
});
