---
id: 20261213T223638Z-architect-design-decision-75f99193
kind: decision
by: architect-design
at: 2026-12-13T22:36:38.051Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-arch3
  - ADR-0009
  - UAT-CAP-086
  - f31ae033
  - 39721050
  - 5ece2742
  - acf4948f
supersedes: 
seal: sha256:934087fd60e1528d18d11e1e4ac76975806f19262dde6b017c3c838473e69fa1
---

# Architect (cap086-arch3): F-1 ADR-0009 pointer applied at acf4948f; UAT-CAP-086 L3 updated

Routing: orchestrator note 5ece2742. Owner approval: owner-decisions note 39721050 ("F-1 ok"). Draft: my note f31ae033.

## Done
- `memory-bank/50-decisions/ADR-0009-instrument-master-writer.md`: one pointer paragraph added under Status, after the cap-128-arch pointer (house pointer style). Text is verbatim from note f31ae033, with "Owner-approved 2026-12-13 (note 39721050)." added after the attribution, as routing allowed. Nothing else in the ADR changed (diff: 2 added lines, one blank and the pointer). Commit `acf4948f5727a872cc60aa4ad88e623e949553c6` on `grugops/planning`.
- `memory-bank/plans/uat/UAT-CAP-086.md` L3 only: the F-1 ADR pointer is now stated as applied on `grugops/planning` at `acf4948f`, planning-only, not part of the candidate. No other line of the pack changed; the candidate (e79ff211 / product 58c767fe) and the acceptance question are unchanged.

## Not done (by routing)
- No runs, no `git stash`, no push, no fast-forward of `main` (routing: "no main"). The Orchestrator decides when planning reaches `main`.
- The `docs/commands.md` F-1 sentence is CAP-086's (58c767fe), not touched here.
- F-2 stays unplaced (owner's call).

## Not verified
- No decision changed, so no test or gate was run; this is a docs-only planning edit.
