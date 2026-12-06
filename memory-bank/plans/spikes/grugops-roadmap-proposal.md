# Proposal to grugops: a product roadmap format

Status: draft for the grugops maintainers, from the capbook-ai-desk owner session of 2026-12-02.
Not a capbook ticket; capbook keeps a local roadmap meanwhile (`memory-bank/plans/roadmap.md`).

## Problem

grugops (kit 2.2.0) has no view above the board. The kit has no roadmap file, template or
contract: `roadmap` occurs in no role, workflow, contract or seed file. What a host gets:

- epics in `memory-bank/plans/epics/`, each with its exit test and dependencies, but no order
  across epics, no size and no stage;
- the board, which is per ticket;
- `metrics.md`, with throughput and lead time but no forecast, and no unit for size
  (Velocity is scrum-only).

So the owner's questions "how far is the milestone, when does it land, what will it cost" are
answered by hand in a chat and lost after it. grugops itself plans with a `.planning/ROADMAP.md`
(GSD), which a host never receives.

Evidence from capbook-ai-desk, first 5 days: 121 tickets in EPIC-001, 70 of them follow-ups found
during the work. Two thirds of delivered size went to follow-ups. Neither fact is visible on any
kit artifact, and both drive the forecast more than the original plan does.

## Proposal

1. **Seed file** `memory-bank/plans/roadmap.md`, one row per milestone or epic:
   milestone, epic, stage (`Done`, `Now`, `Next`, `Later`), short exit test, size, done share,
   forecast, items waiting on the owner. No ticket detail. Plus a `## Forecast basis` section and
   a `## Changes` log. Budget 8192 bytes; older Changes lines roll to
   `archive/roadmap-history.md` (`state-roll.js`).
2. **Contract** `agent-factory/contracts/roadmap.md`, read by `state-check.js`:
   - stage vocabulary closed;
   - a forecast is a range of working days plus a confidence (`high`, `medium`, `low`), never a
     date;
   - an epic with no sized tickets must say `not split` in Size and Forecast;
   - every epic id on the roadmap exists in `plans/epics/`, and every epic appears once;
   - one `_Updated:` line, same form as the board.
3. **Ownership.** BA/PM owns order, stage, exit test and size. The Orchestrator owns Done,
   Forecast and Forecast basis.
4. **Workflow hooks.**
   - Workflow 02 (idea to epics): BA/PM writes the rows when it creates the epics.
   - Workflow 03 (epic to tickets): BA/PM fills Size once the epic is split.
   - Workflow 09 (daily sweep) or each integration batch: the Orchestrator refreshes Done and
     Forecast.
   - Workflow 10 and 12 (sprint review, release): a milestone moves to `Done` only when its exit
     test passed, with the evidence ref.
5. **Metrics that feed it** (add to `metrics.md`, which today cannot produce a forecast):
   - size unit (proposed XS 1, S 2, M 3, L 5) and points to Done per day, split into
     original-plan and follow-up work;
   - follow-up rate: follow-up tickets created per period, and their share of delivered size;
   - critical path: the serial ticket chain left in the current milestone, and its length in
     days at the measured cycle time; the forecast is the longer of pace and critical path;
   - cost per point (optional): output tokens, cache reads and active hours, from the host's
     session logs where the host keeps them; `UNKNOWN - verify` where it does not.

## Forecast method used in capbook (worked example)

- Pace: original-plan points left / original-plan points per day = 98 / 12 = about 8 days.
- Critical path: 11 serial tickets at about 1 day each = about 11 days.
- Forecast: the longer, as a range: 10-12 working days, medium confidence.
- Cost: points left x cost per point (follow-ups included), cross-checked against days x daily
  burn: about 55-70M output tokens.

## Open questions for the maintainers

- Is the roadmap a seed file in every install, or created only by Workflow 02 when epics exist?
- Should the size unit be a config dial (`sizing.points`) rather than fixed?
- Token cost depends on the host. Is a Claude Code log reader in `tools/grugops/` acceptable, or
  should cost stay a manual entry?
- Does a `Now` milestone limit apply (one `Now` at a time, like a WIP limit)?
