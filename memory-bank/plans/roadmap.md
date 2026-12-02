# Roadmap
_Updated: 2026-12-02 by Orchestrator_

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

Size is in points (XS 1, S 2, M 3, L 5) over the epic's original-plan tickets.

| Milestone | Epic | Stage | Exit test (short; full text in the epic) | Features | Size | Done | Forecast | Waits on the owner |
|---|---|---|---|---|---|---|---|---|
| M0 Walking skeleton | EPIC-001 | Now | setup then status passes `verify` on Claude Code, Antigravity CLI and Claude Code in forced role-load mode (3 of 3) | 8 | 150 | 49 (33%) | 10-12 working days (medium) | CAP-110 Antigravity install, CAP-003 spike, CAP-043 acceptance run, batch pushes |
| M1 Allocations, journal, dossiers | EPIC-002 | Next | a contribution goes from `allocate` to a `RECONCILED` decision that the monthly review lists | 7 | not split | 0 | not split | — |
| M2 Monitoring | EPIC-003 | Later | 7 simulated days of scans give exactly the expected notifications | 5 | not split | 0 | not split | — |
| M3 Research and valuation | EPIC-004 | Later | a `ZONE` signal leads to an evidence pack citing the dossier and a linked hold, trim or sell decision | 5 | not split | 0 | not split | — |
| M4 Exploration | EPIC-005 | Later | a repeated deep scan gives a byte-identical shortlist; promoted and passed ideas behave | 4 | not split | 0 | not split | — |
| M5 Learning loop | EPIC-006 | Later | a simulated year gives the section 7.4 records and a confirmed lesson reaches the Allocator's pack | 4 | not split | 0 | not split | — |
| M6 Portability | EPIC-007 | Later | conformance passes on all five harnesses and the table is published | 4 | not split | 0 | not split | — |
| M7 Public release | EPIC-008 | Later | a new user goes from the README to a first verified status pack without help | 4 | not split | 0 | not split | — |

Order: each milestone depends on the ones before it (see each epic's Dependencies). M2 needs M1's
decisions and cash labels; M6 and M7 need everything before them.

## Forecast basis (as of 2026-12-02)

Measured over 2026-11-28 to 2026-12-01 (4 delivery days, about 45 active hours), all sessions
and sub-agents:

- Throughput: 147 points to Done, about 37 a day. Original-plan work: 49 points, about 12 a
  day, flat on every day. Follow-ups (CI, security fixes, hardening): 98 points, two thirds.
- Scope growth: 70 follow-up tickets created in 5 days (1, 9, 23, 26, 11 a day); 19 still open
  (5 P1, 5 P2, 9 P3).
- Cost so far (2026-11-27 to 2026-12-02): 25.8M output tokens, 2.65B cache reads, 77.9M cache
  writes, about 48 active hours.
- Cost per original-plan point, follow-ups included: about 470k output tokens, 52M cache reads,
  1.4M cache writes, about 0.9 active hours.

M0 remaining: about 98 original-plan points.

- By pace: 98 / 12 a day = about 8 working days.
- By critical path: 11 serial tickets after CAP-021 (022, 023, 030, 031, 033, 050, 025/051,
  048, 036/037, 043), about one working day each from start to local merge = about 11 days.
- The longer one binds: 10-12 working days, about 55-70M output tokens, 6-7.5B cache reads.
- Best case about 7 days (P3 follow-ups deferred, follow-up share halved, chain tickets cut from
  the predecessor's branch). Worst case 13-15 days (follow-ups keep two thirds of capacity).

M1 to M7: no forecast until BA/PM splits and sizes each epic (Workflow 03). Feature counts are
shown for shape only; they are not a size.

## Changes
- 2026-12-02: first version (Orchestrator, at the owner's request). M0 forecast 10-12 working days.
