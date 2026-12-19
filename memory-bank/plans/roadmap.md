# Roadmap
_Updated: 2026-12-05 by BA/PM_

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
| M0 Walking skeleton | EPIC-001 | Now | setup then status passes `verify` on Claude Code, Antigravity CLI and Claude Code in forced role-load mode (3 of 3) | 8 | 150 | 56 (37%) | 10–12 active working days (low confidence, conditional on owner availability) | Confirm interactive Antigravity CLI login for CAP-110 (1.5.23 found on the current host). Run CAP-003 and CAP-043. |
| M1 Allocations, journal, dossiers | EPIC-002 | Next | a contribution goes from `allocate` to a `RECONCILED` decision that the monthly review lists | 7 | not split | 0 | not split | — |
| M2 Monitoring | EPIC-003 | Later | 7 simulated days of scans give exactly the expected notifications | 5 | not split | 0 | not split | — |
| M3 Research and valuation | EPIC-004 | Later | a `ZONE` signal leads to an evidence pack citing the dossier and a linked hold, trim or sell decision | 5 | not split | 0 | not split | — |
| M4 Exploration | EPIC-005 | Later | a repeated deep scan gives a byte-identical shortlist; promoted and passed ideas behave | 4 | not split | 0 | not split | — |
| M5 Learning loop | EPIC-006 | Later | a simulated year gives the section 7.4 records and a confirmed lesson reaches the Allocator's pack | 4 | not split | 0 | not split | — |
| M6 Portability | EPIC-007 | Later | conformance passes on all five harnesses and the table is published | 4 | not split | 0 | not split | — |
| M7 Public release | EPIC-008 | Later | a new user goes from the README to a first verified status pack without help | 4 | not split | 0 | not split | — |

Order: each milestone depends on the ones before it (see each epic's Dependencies). M2 needs M1's
decisions and cash labels; M6 and M7 need everything before them.

## Forecast basis (as of 2026-12-05)

- 94 original-plan points remain (150 total, 56 Done). Across all 125 EPIC-001 tickets, 74 are Done (59.2%), 5 are Ready, and 46 are in Backlog.
- Of the 74 follow-up tickets, 55 are Done and 19 are open (3 P1, 6 P2, 10 P3). CAP-014, CAP-021, CAP-121 and CAP-122 closed after hosted CI on `18da678` reported 8,454 passing tests on all five legs. The existing macOS scan timeout from the first attempt passed on a same-commit retry and is recorded in CAP-112. [Batch 37 CI](https://github.com/abitwise/capbook-ai-desk/actions/runs/47398530766)
- CAP-125 (Node 26-only routine CI) and CAP-035 (Desk Lead routing) closed in batch 38. Hosted CI on `43bc461` reported 8,454 passing tests on both Node 26 legs, and the totals job reported both legs equal. [Batch 38 CI](https://github.com/abitwise/capbook-ai-desk/actions/runs/47569299649)
- CAP-043 owns live harness verification of CAP-035's routing. Local main `43bc461` satisfies the build dependencies for CAP-017 and CAP-022. The Antigravity adapter and the three-run acceptance still depend on CAP-110.

Measured over 2026-11-28 to 2026-12-01 (4 delivery days, about 45 active hours), all sessions
and sub-agents:

- Throughput: 147 points to Done, about 37 a day. Original-plan work: 49 points, about 12 a
  day, flat on every day. Follow-ups (CI, security fixes, hardening): 98 points, two thirds.
- Recorded cost (2026-11-27 to 2026-12-02): 25.8M output tokens, 2.65B cache reads, 77.9M cache
  writes, about 48 active hours.
- Cost per original-plan point, follow-ups included: about 470k output tokens, 52M cache reads,
  1.4M cache writes, about 0.9 active hours.

At the historical pace of 12 original-plan points per delivery day, 96 points represent about 8 active working days. (Path corrected 2026-12-19, notes 4684d8d4 and cd8534e8.) The serial path is now 6 tickets: CAP-046, CAP-031, CAP-033, CAP-048, CAP-037 and CAP-043. CAP-050 and CAP-051 are no longer steps on it: CAP-050 needs no unmerged ticket and merges before CAP-033, and CAP-051 follows CAP-050 and CAP-041 and merges before CAP-048. The range of 10–12 active working days was set on the old 10-ticket path and has not been recalculated; it stays a low-confidence planning range. Acceptance, integration, and Antigravity access affect the calendar date.

M1 to M7: no forecast until BA/PM splits and sizes each epic (Workflow 03). Feature counts are
shown for shape only; they are not a size.

## Changes
- 2026-12-05 — BA/PM cut follow-ups CAP-126 (minimatch advisory, P2) and CAP-127 (totals job Node, P3) into Ready; counts updated.
- 2026-12-04 — Reconciled M0 progress and owner dependencies after CAP-124 passed hosted CI. Corrected the remaining original-plan points to 101 and lowered forecast confidence while owner dependencies remain open.
- 2026-12-02: first version (Orchestrator, at the owner's request). M0 forecast 10-12 working days.
