---
id: 20261127T220416Z-ba-pm-decision-c3f4dac1
kind: decision
by: ba-pm
at: 2026-11-27T22:04:16.273Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - EPIC-001
  - ADR-0001
  - ADR-0002
  - ADR-0016
  - NFR-01
  - NFR-08
  - NFR-09
  - NFR-12
  - NFR-13
supersedes: 20261127T215525Z-ba-pm-decision-bb0c2722
seal: sha256:3d5ab65cd9bdb7c09cab59016774871f486d648ebfa302e54024310a9f030963
---

Revised ticket (supersedes the previous note for this ticket; revised for owner decisions 1 to 16, context owner-decisions) CAP-001 "Toolchain scaffold with lint, typecheck, test, build and licence gate", memory-bank/plans/tickets/CAP-001.md (Workflow 03).

Column: Ready. Size: M. Priority: P1. Epic: EPIC-001. Feature: none (build-internal).

Value: The owner, as maintainer, and every later ticket need real commands. Today no code exists and every command in `AGENTS.md` and greenfield-plan section 6 is `UNKNOWN - verify`. Value: the four mandatory gates (lint, typecheck, unit, build) become runnable, the determinism and network bans are enforced from the first line of code, and the licence rule of design section 16 becomes a check instead of a habit.

Scope: 7 items; out of scope: The CI workflow (CAP-004). Any book command. Filling the `AGENTS.md` command slots: the AGENTS.md Scribe does that once these commands are proven (Workflow 00 step 3).

Acceptance: 5 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on every CI Node version (ADR-0016) on Linux and macOS; NFR-08: 0 network imports or `fetch` in `src/core` (lint-enforced); 0 telemetry; fixtures and examples synthetic only; NFR-09: runtime `dependencies` are exactly `yaml` and `zod`; kit roles and workflows are plain markdown; NFR-12: 0 packages in `package-lock.json` (direct or transitive) with a licence outside the ADR-0001 allowlist; NFR-13: lint, typecheck, unit and build pass on the ADR-0016 matrix (floor Node >=24.11.0, plus 24.x and 26.x) on Linux and macOS; Windows through WSL (owner decision 3).

Dependencies: None. First ticket.

Readiness: All Definition of Ready checks hold. Revised for owner decision 2: the Node floor is 24 LTS (ADR-0016, being written in parallel subtask gf-arch3; ADR-0001 already carries the amendment pointer).
