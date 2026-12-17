# PawCare Workspace Layout Design

## Intent

Make each PawCare task visually distinct and easy to complete. The current
reservation table embeds cancellation, rescheduling, completion, and history
controls in every row, making the table crowded and hard to scan.

## Goals

- Keep the reservation list focused on filtering and reading reservation data.
- Give each operation its own workspace with only the fields needed for that
  operation.
- Preserve the existing backend APIs, validation, feedback messages, and
  reservation/report behavior.
- Keep the interface usable at the current desktop size and narrow screens.

## Non-goals

- No backend/API or database changes.
- No change to business rules or operation availability.
- No new UI framework or dependency.

## Approaches

1. **Separate tabs (selected):** each task has a dedicated workspace. This
   removes the inline controls from every table row and avoids a long page of
   simultaneous forms.
2. **Separate sections on one page:** also separates the forms, but leaves all
   workspaces competing for space and makes the page substantially longer.

## Design

Add a clear navigation row with these workspaces:

- **Danh sách:** filters and reservation data only; no inline operation forms
  except for a dedicated **Huỷ** action in the action column for BOOKED
  reservations. Selecting it must show a confirmation step before cancellation.
- **Tạo đơn:** the existing reservation creation form.
- **Đổi lịch:** select a reservation and enter the new check-in date.
- **Hoàn tất:** select a reservation and optionally enter its loyalty code.
- **Lịch sử:** select a reservation and display its persisted reschedule log.
- **Báo cáo:** select a date and display capacity and revenue.

Selectors for rescheduling, cancellation, and completion should offer only
BOOKED reservations; cancellation is initiated only by its list action.
History should allow any existing reservation. Forms remain independent:
changing tabs must not submit an operation, and successful operations
continue to refresh the list and show the existing success/error banner.

Use the existing React state and API helpers. Keep the existing visual style,
with responsive tabs and forms that wrap cleanly on small screens.

## Verification

- A focused frontend test verifies that navigation switches workspaces and
  that only the confirmed cancellation action appears in the reservation
  table, not rescheduling, completion, or history controls.
- `npm test` and `npm run build` pass.
- Manually verify the app opens on the reservation list and each tab exposes
  only its own task.
