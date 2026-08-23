# Phase 6 — Tasks

> Read `00-OVERVIEW.md` first. Requires Phase 2 complete (needs Members to assign
> as assignees). Independent of Phases 3–5 otherwise.

## Goal

A dedicated task-tracking module with status, checklists, assignees, and both a
board/list view and a per-task detail view.

## In scope

- `Task` CRUD (title, description, status, priority, due_date, category)
- `TaskAssignee` — assign one or more members to a task
- `TaskChecklistItem` — sub-steps within a task, toggleable done/not-done
- `TaskComment` — lightweight activity/notes log on a task
- All Tasks page: board view grouped by status (kanban columns) by default,
  togglable to group by assignee or category; overall progress stats (e.g. "3/8
  done")
- Task Detail page: full single-task view

## Out of scope (do not build yet)

- Automatic status transitions — status is manual, but the UI should nudge
  ("All checklist items done — mark as Done?") when the last checklist item is
  checked. Do not auto-set status.
- Dashboard-level task aggregation (Phase 8) — this phase only needs the All Tasks
  page's own summary stats, not a cross-module dashboard

## Schema used this phase

```
Task
 ├─ id, session_id, title, description
 ├─ status (NOT_STARTED|IN_PROGRESS|DONE|BLOCKED)
 ├─ priority, due_date, category, created_at, updated_at, completed_at
TaskAssignee
 ├─ id, task_id, member_id
TaskChecklistItem
 ├─ id, task_id, label, is_done, sort_order
TaskComment
 ├─ id, task_id, note, created_at
```
References `Member` (Phase 2).

## Backend work

- `app/routers/tasks.py`:
  - `POST /tasks`, `GET /tasks?session_id=X&status=&assignee_id=&category=`,
    `GET /tasks/{id}`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}`
  - `POST /tasks/{id}/assignees`, `DELETE /tasks/{id}/assignees/{member_id}`
  - `POST /tasks/{id}/checklist`, `PATCH /checklist-items/{id}` (toggle done, edit
    label), `DELETE /checklist-items/{id}`
  - `POST /tasks/{id}/comments`
  - `GET /sessions/{id}/tasks/summary` — counts by status, overdue count,
    unassigned count (for the All Tasks page header stats)
- `completed_at` auto-set when status transitions to DONE (server-side), cleared if
  moved out of DONE

## Frontend work

- `pages/Tasks/TaskBoard.jsx`:
  - Kanban columns by status (default), with a view-toggle to group by assignee or
    category instead — same underlying data, different grouping, per
    `00-OVERVIEW.md` UI direction
  - Summary stats bar at top (completion %, overdue, unassigned)
  - Quick-create task action
- `pages/Tasks/TaskDetail.jsx`:
  - Title/description/status/priority/due-date/category edit
  - Checklist with add/toggle/reorder; "mark as Done?" prompt when all items check
    off (dismissible, not forced)
  - Assignee picker (multi-select members)
  - Comment/activity log, newest first

## Done checklist

- [ ] Can create a task with all fields, assign multiple members
- [ ] Checklist items can be added/toggled; completing the last one prompts (but
      does not force) a status change to Done
- [ ] Board view groups correctly by status/assignee/category via toggle
- [ ] Task detail page shows full info, checklist, assignees, comments
- [ ] Summary stats (completion %, overdue, unassigned) are accurate
