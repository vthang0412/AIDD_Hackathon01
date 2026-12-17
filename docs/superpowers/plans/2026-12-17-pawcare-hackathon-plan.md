# PawCare Hackathon 01 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development.

**Goal:** Complete cancellation, rescheduling/history, completion/reporting, and the React controls with real MySQL persistence.

**Architecture:** Add JPA entities/repositories for stay and reschedule data; keep domain rules in `StayService`; expose REST operations in `StayController`; extend the existing React API module and page.

**Tech Stack:** Java 17, Spring Boot 3.3.5, Spring Data JPA, MySQL 8, React 18, Vite.

**Spec:** `docs/superpowers/specs/2026-12-17-pawcare-hackathon-design.md`

## Global Constraints
- TODAY = 2026-12-20 from PAWCARE_TODAY.
- SMALL=200000 and LARGE=250000 VND per night.
- Capacity is 4 BOOKED stays per kennel type and check-in date.
- Errors use `{ "error": "..." }` with 400/404/409.
- English names for all new files, classes, variables, tables, and columns.

## Review Focus
- Invalid status filter must return 400, not 500.
- Pet-name normalization must trim and ignore case.
- Past check-in dates and equal new dates must be blocked.
- Capacity must count matching BOOKED types only.
- PAW10, 1-night stays, and 100,000 maximum discount must be pinned.

### Task 1: Fix filtering and cancellation
- **Files:** StayService, StayController, StayRepository, App.jsx, staysApi.js, tests for StayService or real curl script.
- [ ] Write tests for name/status filtering and invalid status.
- [ ] Verify tests fail.
- [ ] Implement safe enum parsing and `petName` filtering.
- [ ] Implement `PUT /api/stays/{id}/cancel`.
- [ ] Add name field and cancel buttons.
- [ ] Run backend tests and frontend build.
- [ ] Commit.

### Task 2: Add reschedule history and fees
- **Files:** RescheduleLog.java, RescheduleLogRepository.java, StayRepository.java, StayService.java, StayController.java, CompleteStayRequest/RescheduleStayRequest DTOs, App.jsx, staysApi.js.
- [ ] Write failing tests for notice tiers, limit, old date, and matching-type capacity.
- [ ] Verify tests fail.
- [ ] Implement strict date parsing and reschedule fee calculation.
- [ ] Create reschedule log entity/repository and persist every successful reschedule.
- [ ] Add reschedule endpoint and UI history panel.
- [ ] Run tests/build and real curl proof.
- [ ] Commit.

### Task 3: Add completion and daily report
- **Files:** CompleteStayRequest.java, StayService.java, StayController.java, App.jsx, staysApi.js.
- [ ] Write failing tests for PAW10, no code, invalid code, 1-night PAW10, not-yet-arrived, and report totals.
- [ ] Verify tests fail.
- [ ] Implement completion fields and status transition.
- [ ] Implement `GET /api/reports/daily?date=...`.
- [ ] Add completion controls and report UI.
- [ ] Run tests/build and real HTTP proofs.
- [ ] Commit.

### Task 4: Complete agent review and submission evidence
- **Files:** submission.md.
- [ ] Review `sample-agent.diff` and record exactly three defects.
- [ ] Record real success/error curl cases for sections 4.1–4.3.
- [ ] Record git log, diff stat, status, and frontend build.
- [ ] Commit.

### Task 5: Final verification and repository handoff
- [ ] Reload init.sql, stop/start backend as required.
- [ ] Verify existing create/list behavior, all new endpoints, and UI build.
- [ ] Verify no `.env`, build, `.gradle`, `node_modules`, or `dist` is tracked.
- [ ] Capture final git status and diff stat.
- [ ] Commit final evidence and push to the named GitHub repository.
