import { describe, expect, it } from "vitest";

import {
  DEFAULT_TASK_FILTERS,
  dueInfo,
  filterPanelCount,
  hasAnyFilter,
  parseTaskFilters,
  searchOrExpression,
  serializeTaskFilters,
  TASK_SEARCH_MAX,
} from "@/lib/tasks/filters";

describe("task filters URL state", () => {
  it("falls back to defaults for missing or invalid params", () => {
    expect(parseTaskFilters({})).toEqual(DEFAULT_TASK_FILTERS);
    expect(
      parseTaskFilters({
        q: "  hello   world  ",
        quick: "bogus",
        priority: "nope,high",
        status: "blocked",
        assignee: "../../etc",
        sort: "random",
        page: "abc",
      }),
    ).toEqual({
      q: "hello world",
      quick: null,
      priority: ["high"],
      status: [],
      assignee: "anyone",
      sort: "due",
      page: 1,
    });
  });

  it("parses valid quick, priority, status, assignee, sort and page params", () => {
    const uuid = "6f1c2d3e-4b5a-4c6d-8e7f-0123456789ab";
    expect(
      parseTaskFilters({
        quick: "overdue",
        priority: "low,high,low",
        status: "done,todo",
        assignee: uuid,
        sort: "priority",
        page: "3",
      }),
    ).toEqual({
      q: "",
      quick: "overdue",
      priority: ["low", "high"],
      status: ["todo", "done"],
      assignee: uuid,
      sort: "priority",
      page: 3,
    });
    expect(parseTaskFilters({ assignee: "unassigned" }).assignee).toBe("unassigned");
    expect(parseTaskFilters({ page: "0" }).page).toBe(1);
    expect(parseTaskFilters({ page: "9999" }).page).toBe(200);
    expect(parseTaskFilters({ q: "x".repeat(300) }).q).toHaveLength(TASK_SEARCH_MAX);
  });

  it("takes the first value when a param is repeated", () => {
    expect(parseTaskFilters({ quick: ["today", "overdue"], q: ["first", "second"] })).toMatchObject({
      quick: "today",
      q: "first",
    });
  });

  it("serializes only non-default values and omits sort when asked", () => {
    expect(serializeTaskFilters(DEFAULT_TASK_FILTERS)).toBe("");
    const filters = {
      q: "kawi",
      quick: "assigned" as const,
      priority: ["high" as const],
      status: ["todo" as const],
      assignee: "unassigned",
      sort: "updated" as const,
      page: 2,
    };
    expect(serializeTaskFilters(filters)).toBe(
      "?q=kawi&quick=assigned&priority=high&status=todo&assignee=unassigned&sort=updated&page=2",
    );
    expect(serializeTaskFilters(filters, { includeSort: false })).toBe(
      "?q=kawi&quick=assigned&priority=high&status=todo&assignee=unassigned&page=2",
    );
  });

  it("round-trips parsed filters through serialization", () => {
    const filters = parseTaskFilters({ q: "launch", quick: "today", priority: "medium", page: "2" });
    expect(parseTaskFilters(Object.fromEntries(new URLSearchParams(serializeTaskFilters(filters))))).toEqual(filters);
  });

  it("counts panel filters separately from quick chips/search", () => {
    expect(hasAnyFilter(DEFAULT_TASK_FILTERS)).toBe(false);
    expect(hasAnyFilter({ ...DEFAULT_TASK_FILTERS, quick: "overdue" })).toBe(true);
    expect(hasAnyFilter({ ...DEFAULT_TASK_FILTERS, q: "x" })).toBe(true);
    expect(filterPanelCount(DEFAULT_TASK_FILTERS)).toBe(0);
    expect(
      filterPanelCount({ ...DEFAULT_TASK_FILTERS, priority: ["high", "low"], status: ["todo"], assignee: "unassigned", quick: "today" }),
    ).toBe(4);
  });
});

describe("search expression", () => {
  it("wraps the pattern for title/description ILIKE and escapes quotes", () => {
    expect(searchOrExpression("kawi")).toBe('title.ilike."*kawi*",description.ilike."*kawi*"');
    expect(searchOrExpression('a"b\\c')).toBe('title.ilike."*a\\"b\\\\c*",description.ilike."*a\\"b\\\\c*"');
  });
});

describe("dueInfo (PRD VIEW-04)", () => {
  it("flags overdue only when not done and due before today", () => {
    expect(dueInfo("2026-12-20", "2026-12-23", "todo")).toEqual({ kind: "overdue", days: 3 });
    expect(dueInfo("2026-12-20", "2026-12-23", "done")).toEqual({ kind: "upcoming", days: -3 });
    expect(dueInfo("2026-12-20", "2026-12-23", "in_progress")).toEqual({ kind: "overdue", days: 3 });
  });

  it("flags due today only when not done", () => {
    expect(dueInfo("2026-12-23", "2026-12-23", "todo")).toEqual({ kind: "today", days: 0 });
    expect(dueInfo("2026-12-23", "2026-12-23", "in_progress")).toEqual({ kind: "today", days: 0 });
    expect(dueInfo("2026-12-23", "2026-12-23", "done")).toEqual({ kind: "upcoming", days: 0 });
  });

  it("handles future dates, no due date and year boundaries", () => {
    expect(dueInfo("2026-12-24", "2026-12-23", "todo")).toEqual({ kind: "upcoming", days: 1 });
    expect(dueInfo(null, "2026-12-23", "todo")).toEqual({ kind: "none", days: 0 });
    expect(dueInfo("2027-01-02", "2026-12-31", "todo")).toEqual({ kind: "upcoming", days: 2 });
    expect(dueInfo("2026-12-31", "2027-01-02", "todo")).toEqual({ kind: "overdue", days: 2 });
  });
});
