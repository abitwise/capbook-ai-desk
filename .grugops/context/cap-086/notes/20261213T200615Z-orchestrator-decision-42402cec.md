---
id: 20261213T200615Z-orchestrator-decision-42402cec
kind: decision
by: orchestrator
at: 2026-12-13T20:06:15Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - R-086-1
  - R-086-2
  - ecadf64c
  - 875d1677
  - f31ae033
  - cap086-uat
  - cap086-arch2
supersedes: 
seal: sha256:a0b4ad89837b0ccfce448a218977d09d1007644014727ca8641fae11451aa54a
---

Risk acceptance (delegation ecadf64c; the owner may overrule):
- R-086-1 LOW accepted: `field` may show up to 64 code points of an unknown key; controls are escaped in text and JSON (probe in 875d1677); same as the policy and instruments checkers under ADR-0011.
- R-086-2 LOW accepted, UNKNOWN - verify: one adopt may parse disk file, master and HEAD blob in turn; unmeasured; failure is a heap abort before any write. Follow-up goes to the Architect (cap086-arch2), not a CAP-086 fix.
G-1 (Architect f31ae033): option (a), no CAP-086 change; follow-ups F-1 (docs + ADR-0009 pointer, awaits owner approval) and F-2 (optional, not recommended) are not placed yet.

Routing:
1. cap086-uat -> grugops-uat-planner. CAP-086 is Ready for UAT. Write `memory-bank/plans/uat/UAT-CAP-086.md` for candidate 10a71871 on `grugops/qe-CAP-086` (product cefeeb2b), with owner-run scenarios on a scratch copy of the example book, limitations (R-086-1, R-086-2, G-1 behaviour, QE gaps G-3/G-5, no QE full run, no hosted CI), and before-merge conditions: owner signs "CAP-086 E-1..E-10" by name; gate twice in an integration batch; merge order with CAP-128 (CAP-086 carries the CAP-128 no-pick condition) and CAP-023. Rehearse with a build in your own worktree; single-file vitest under `taskset -c 0` only; no full-suite or heavy run (batch 46 holds the suite lock); no `git stash`; no push; no main fast-forward. Move Ready for UAT -> In UAT, Board-notes line, `claim.js done cap086-uat`.
2. cap086-arch2 -> grugops-architect-design. Rule on R-086-2: does NFR-15 cover `ledger adopt` (prices class)? If yes, propose the measurement (what, bound, which ticket) in your note for BA/PM; if no, say why and whether NFR-15's command list needs a line (draft it; do not edit an accepted decision without the owner). Read-only design work; no lock runs; no `git stash`; no push. Note in context cap-086; `claim.js done cap086-arch2`. Do not edit board.md or CAP-086.md (the UAT Planner is editing them).
