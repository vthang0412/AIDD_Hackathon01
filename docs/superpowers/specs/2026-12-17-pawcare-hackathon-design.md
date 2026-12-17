# PawCare Hackathon 01 Design

## Intent
Complete the three missing PawCare features while preserving the existing stay list and create-stay behavior.

## Goals
- Add pet-name filtering that composes with status filtering.
- Add cancellation, rescheduling with history, completion with discounts, and daily reports.
- Add the matching React controls and persist reschedule history in MySQL.
- Keep errors in the form `{"error":"..."}` with HTTP 400, 404, or 409 as specified.
- Keep credentials and build/generated directories out of Git.

## Non-goals
- Authentication, authorization, multi-tenant behavior, or redesign of unrelated pages.
- Changing the starter data or the fixed system date.
- Changing existing creation and price rules outside the requested features.

## Constraints
- Java 17, Spring Boot 3, MySQL 8, React/Vite.
- Fixed TODAY is read from `PAWCARE_TODAY`; the value remains `2026-12-20`.
- SMALL and LARGE remain 200,000 and 250,000 VND per night.
- Each kennel type has four BOOKED places per check-in date.
- Rounding of percentage discounts and fees is to the nearest whole VND using decimal arithmetic.
- Existing status and creation endpoints remain backward compatible.

## Approaches
1. Use JPA entities/repositories for reschedule history and existing stays. This is selected because it is idiomatic for the starter stack and keeps transactions in the Spring service.
2. Put all business rules in `StayService`, validate HTTP inputs in DTO/controller layers, and return domain responses through `StayController`.
3. Keep a separate React API module and add focused controls to the existing page rather than introducing a router or component framework.

## API and Persistence
- `GET /api/stays` accepts optional `status` and `petName`.
- `PUT /api/stays/{id}/cancel` returns the updated stay.
- `PUT /api/stays/{id}/reschedule` accepts `{ "newDate": "YYYY-MM-DD" }` and returns `{ "stay", "fee", "history" }`.
- `PUT /api/stays/{id}/complete` accepts optional `{ "loyaltyCode": "PAW10" }` and returns the updated stay.
- `GET /api/reports/daily?date=YYYY-MM-DD` returns capacity and revenue fields.

A `reschedule_logs` table stores one row per successful reschedule with `stay_id`, `old_date`, `new_date`, `days_before`, `fee`, and `created_at`.

## Error Rules
- Invalid status filter or malformed/invalid date input: 400.
- Missing stay: 404.
- Invalid status transition, past check-in date, reschedule limit, or full capacity: 409.
- Invalid loyalty code or PAW10 on a one-night stay: 400.

## UI
The existing list gains a pet-name filter, cancel/reschedule/complete actions, a reschedule-history panel, and a daily-report form.

## Review Checks
- Mixed status and pet-name filters.
- Invalid status and invalid calendar dates.
- Capacity is counted only for matching kennel type and BOOKED status.
- Reschedule notices use TODAY minus old check-in date and 2-day maximum limit.
- PAW10 cap, no-code completion, and completed-state immutability.
