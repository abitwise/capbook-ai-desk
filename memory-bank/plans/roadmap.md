# Roadmap
_Updated: 2026-12-04 by Orchestrator_

<!--
  FORMAT — clear voice; this is a technical file, not a role prompt.

  The milestone view above the board. It holds one row per milestone and no ticket detail:
  ticket state lives on memory-bank/plans/board.md, epic scope and exit tests in
  memory-bank/plans/epics/. The order and exit tests come from the design document, section 17.

  Owner: BA/PM owns the rows (order, stage, exit test, size once the epic is split).
  The Orchestrator refreshes the Done and Forecast cells and the Forecast basis section at each
  integration batch, from the board, git history and the session logs.

  Rules:
  - A forecast is a range of working days with a confidence, never a promised date.
  - An epic that is not split into sized tickets has no forecast: write `not split`.
  - Stage is one of: Done, Now, Next, Later.
  - Keep this file under 8192 bytes. Older Changes lines move to
    memory-bank/plans/archive/roadmap-history.md.
  - Local file: the grugops kit (v2.2.0) defines no roadmap format. Proposal recorded in
    memory-bank/plans/spikes/grugops-roadmap-proposal.md.
-->

## Milestones

Size and Done use points (XS 1, S 2, M 3, L 5) over the epic's original-plan tickets. The M0 baseline covers the 51 EPIC-001 tickets in CAP-001 through CAP-052.

| Milestone | Epic | Stage | Exit test (short; full text in the epic) | Features | Size | Done | Forecast | Waits on the owner |
|---|---|---|---|---|---|---|---|---|
| M0 Walking skeleton | EPIC-001 | Now | setup then status passes `verify` on Claude Code, Antigravity CLI and Claude Code in forced role-load mode (3 of 3) | 8 | 150 | 49 (33%) | 10–12 active working days (low confidence, conditional on owner availability) | Confirm interactive Antigravity CLI login for CAP-110 (1.5.23 found on the current host). Run CAP-003 and CAP-043. |
| M1 Allocations, journal, dossiers | EPIC-002 | Next | a contribution goes from `allocate` to a `RECONCILED` decision that the monthly review lists | 7 | not split | 0 | not split | — |
| M2 Monitoring | EPIC-003 | Later | 7 simulated days of scans give exactly the expected notifications | 5 | not split | 0 | not split | — |
| M3 Research and valuation | EPIC-004 | Later | a `ZONE` signal leads to an evidence pack citing the dossier and a linked hold, trim or sell decision | 5 | not split | 0 | not split | — |
| M4 Exploration | EPIC-005 | Later | a repeated deep scan gives a byte-identical shortlist; promoted and passed ideas behave | 4 | not split | 0 | not split | — |
| M5 Learning loop | EPIC-006 | Later | a simulated year gives the section 7.4 records and a confirmed lesson reaches the Allocator's pack | 4 | not split | 0 | not split | — |
| M6 Portability | EPIC-007 | Later | conformance passes on all five harnesses and the table is published | 4 | not split | 0 | not split | — |
| M7 Public release | EPIC-008 | Later | a new user goes from the README to a first verified status pack without help | 4 | not split | 0 | not split | — |

Order: each milestone depends on the ones before it (see each epic's Dependencies). M2 needs M1's
decisions and cash labels; M6 and M7 need everything before them.

## Forecast basis (as of 2026-12-04)

- 101 original-plan points remain (150 total, 49 Done). Across all 123 EPIC-001 tickets, 68 are Done (55.3%), 4 are in UAT, 1 is Ready for UAT, 1 is in development, 3 are Ready, and 46 are in Backlog.
- Of the 72 follow-up tickets, 52 are Done and 20 are open (6 P1, 5 P2, 9 P3). CAP-124 closed after the five-leg CI matrix and test-total check passed on `51a16c4`. CAP-121 joined local main `18da678` after the combined gate passed 8,454 tests twice. The owner pushed `18da678`. Four hosted legs passed. One existing scan test timed out on Node 24.x on macOS, so the failed leg is retrying on the same commit. [Batch 37 CI](https://github.com/abitwise/capbook-ai-desk/actions/runs/47398530766)
- CAP-125 implements the owner's Node 26-only routine CI decision. The exact candidate is in local verification.
- CAP-035's Desk Lead routing change passed the local gate and is Ready for UAT. CAP-043 owns live harness verification. Local main `18da678` satisfies the build dependencies for CAP-017 and CAP-022. The Antigravity adapter and the three-run acceptance still depend on CAP-110.

Measured over 2026-11-28 to 2026-12-01 (4 delivery days, about 45 active hours), all sessions
and sub-agents:

- Throughput: 147 points to Done, about 37 a day. Original-plan work: 49 points, about 12 a
  day, flat on every day. Follow-ups (CI, security fixes, hardening): 98 points, two thirds.
- Recorded cost (2026-11-27 to 2026-12-02): 25.8M output tokens, 2.65B cache reads, 77.9M cache
  writes, about 48 active hours.
- Cost per original-plan point, follow-ups included: about 470k output tokens, 52M cache reads,
  1.4M cache writes, about 0.9 active hours.

At the historical pace of 12 original-plan points per delivery day, 101 points represent about 8–9 active working days. The serial path from CAP-022 through CAP-023, CAP-030, CAP-031, CAP-033, CAP-050, CAP-051, CAP-048, CAP-036 and CAP-043 has 10 tickets after CAP-021 lands. At roughly one active day per serial step, the roadmap retains 10–12 active working days as a low-confidence planning range. Acceptance, integration, and Antigravity access affect the calendar date.

M1 to M7: no forecast until BA/PM splits and sizes each epic (Workflow 03). Feature counts are
shown for shape only; they are not a size.

## Changes
- 2026-12-04 — Reconciled M0 progress and owner dependencies after CAP-124 passed hosted CI. Corrected the remaining original-plan points to 101 and lowered forecast confidence while owner dependencies remain open.
- 2026-12-02: first version (Orchestrator, at the owner's request). M0 forecast 10-12 working days.
