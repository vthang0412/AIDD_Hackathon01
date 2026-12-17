# PawCare Project Conventions

## Scope and Naming
- Product names and field names are meaningful English names.
- Java classes, methods, variables, MySQL tables, and columns use English.
- Keep API responses and JSON field names in camelCase.
- Do not rename existing public classes or existing API fields.

## Validation and Errors
- Every expected domain error is returned as `{"error":"..."}`.
- Use 400 for malformed input, 404 for missing stays, and 409 for status/rule violations.
- Do not return 500 for invalid enum/filter/status or date input.
- Preserve transactions for cancel, reschedule, and completion updates.

## Business Constants
- TODAY comes from `PAWCARE_TODAY`; never hardcode a new default over the configured 2026-12-20 value.
- SMALL = 200000 VND/night; LARGE = 250000 VND/night.
- Maximum capacity is four BOOKED stays per `checkInDate` and `kennelType`.
- A stay may be rescheduled at most twice.

## Verification
- Every new behavior must have a focused test or real HTTP curl proof.
- Run the database init file between independent scenarios.
- Stop the backend before init.sql and restart it afterward.
- Do not commit `.env`, backend build outputs, `.gradle`, frontend `node_modules`, or `dist`.
