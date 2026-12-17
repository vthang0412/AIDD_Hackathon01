# PawCare Workspace Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the crowded per-row operation forms with distinct PawCare workspaces while retaining only a confirmed cancel action in the reservation table.

**Architecture:** Keep the existing single-page React app and switch its main content using a local `activeTab` state. Reuse existing API helpers and loaded stay data; give each operation tab a focused selector/form, and keep cancellation as a separate confirmation step from the list row.

**Tech Stack:** React 18, Vite, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-17-pawcare-workspace-layout-design.md`

## Global Constraints

- Preserve the existing backend APIs, validation, feedback messages, and reservation/report behavior.
- No backend/API or database changes.
- No new UI framework or dependency.
- Forms remain independent: changing tabs must not submit an operation.
- Successful operations continue to refresh the list and show the existing success/error banner.

## Review Focus

- Switching tabs while an operation is pending must not submit or accidentally change the selected reservation; test navigation changes the active workspace without invoking submit handlers.
- A non-BOOKED reservation must not expose cancellation, rescheduling, or completion controls; test the list's cancel action is gated by `BOOKED`, and operation selectors are populated from BOOKED stays.
- Cancellation must require explicit confirmation and allow backing out; test selecting cancel displays a confirmation state and that only the confirm control calls the cancellation handler.
- An empty reservation list must leave operation forms usable and selectors in a clear empty state; test empty-state content and disabled submit controls.
- History must remain available for cancelled and completed stays; test history selection is not restricted to BOOKED records.

---

### Task 1: Separate PawCare workspaces

**Files:**
- Modify: `pawcare-clinic/frontend/src/App.jsx`
- Modify: `pawcare-clinic/frontend/src/styles.css`
- Modify: `pawcare-clinic/frontend/src/App.test.js`
- Commit: `docs/superpowers/specs/2026-12-17-pawcare-workspace-layout-design.md`
- Commit: `docs/superpowers/plans/2026-12-17-pawcare-workspace-layout.md`

**Interfaces:**
- Consumes: Existing `fetchStays`, `createStay`, `cancelStay`, `rescheduleStay`, `completeStay`, `fetchRescheduleHistory`, and `fetchDailyReport` helpers from `src/api/staysApi.js`.
- Produces: Local workspace navigation for `list`, `create`, `reschedule`, `complete`, `history`, and `report`; cancellation confirmation state for a selected booked stay.

- [ ] **Step 1: Write failing tests** in `src/App.test.js` for workspace navigation and task separation:
  - Verify each of the six workspaces is represented by a navigation control.
  - Verify the reservation list retains only a BOOKED-gated cancel action, not inline reschedule, completion, or history controls.
  - Verify the cancel-confirmation UI has separate confirm and back-out controls, with cancellation called only from confirmation.
  - Verify reschedule/completion selectors use BOOKED stays and history can select any stay.
  - Verify empty BOOKED data produces a clear empty state and does not allow submitting operations without a selected stay.

- [ ] **Step 2: Run the frontend test to verify it fails** because the current single-page UI has no workspaces and its row includes all operation controls.

  Run: `Set-Location pawcare-clinic/frontend; npm test`
  Expected: FAIL with assertions that identify the missing workspace/cancel confirmation behavior.

- [ ] **Step 3: Implement workspace navigation and focused content** in `src/App.jsx`.
  - Start on `list`.
  - Keep filtering and reservation data on `list`; keep only a cancel button for BOOKED rows.
  - When cancel is selected, show the selected pet/ID and explicit `Xác nhận huỷ` and `Quay lại` buttons. Do not call `cancelStay` before confirmation.
  - Put create, reschedule, complete, history, and daily report forms/results in their own tabs.
  - Reuse the existing API helpers and preserve success/error handling and list refresh behavior.
  - Restrict reschedule and completion selection to BOOKED stays; history allows all stays.
  - Provide clear empty selection/list states and disable submit buttons when no valid stay is selected.

- [ ] **Step 4: Add responsive workspace styling** in `src/styles.css` for the navigation, selected tab, focused form panels, and cancellation confirmation. Keep the existing color palette and ensure controls wrap without overflowing at narrow widths.

- [ ] **Step 5: Run focused frontend tests and build.**

  Run: `Set-Location pawcare-clinic/frontend; npm test`
  Expected: All workspace behavior tests pass.

  Run: `Set-Location pawcare-clinic/frontend; npm run build`
  Expected: Vite production build completes successfully.

- [ ] **Step 6: Manually verify the interface** at `http://localhost:5173/`: list is the initial workspace; only cancel is present in the row action column; cancel can be backed out or confirmed; each other tab contains only its corresponding work; navigation does not submit forms.

- [ ] **Step 7: Commit the workspace redesign.**

```bash
git add pawcare-clinic/frontend/src/App.jsx pawcare-clinic/frontend/src/styles.css pawcare-clinic/frontend/src/App.test.js docs/superpowers/specs/2026-12-17-pawcare-workspace-layout-design.md docs/superpowers/plans/2026-12-17-pawcare-workspace-layout.md
git commit -m "Separate PawCare operation workspaces"
```
