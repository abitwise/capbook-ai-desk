---
id: 20261213T171919Z-uat-planner-observation-57d678c4
kind: observation
by: uat-planner
at: 2026-12-13T17:19:19.987Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-024
  - CAP-024
  - memory-bank/plans/uat/UAT-CAP-024.md
  - memory-bank/plans/tickets/CAP-024.md
  - memory-bank/plans/board.md
  - 39b243cc
  - cd26d704
  - 20261213T171600Z-orchestrator-decision-8ab12d16
supersedes: 
seal: sha256:611cbb307b21cc67deda3e0c5bf4c282479ed9421cd8a9224614421c8a4bd05e
---

# UAT Planner: UAT-CAP-024 result PENDING (no owner sign-off); rehearsal evidence; CAP-024 Ready for UAT to In UAT (cap024-uat)

## UAT result
PENDING. No human has answered. No sign-off is recorded, and no agent signs. CAP-024 waits In UAT for the owner's accept, accept with notes, or hold, plus a separate E-1..E-3 signature. Lean mode: the Orchestrator takes it from In UAT after the answer.

## Rehearsal (not a sign-off)
- 2026-12-13 ~17:15Z, Linux, `sh` = dash, Node v26.14.0. U2 to U13 ran once end to end, in order, as one script in the session scratchpad, against `/tmp/capdesk-cap024/dist` (built 16:53Z; last src commit 13:22Z; src at 39b243cc is identical to cd26d704). Scratch books only; the worktree was not written; no test, no build, no suite lock taken.
- Every expected line in the pack was seen, including the ids: prices `sha256:7321b662…` (as-of 2026-11-27, equals compute and UAT-CAP-022 U4) and `sha256:dcc7cb96…` (2026-11-28, equals compute); commit counts 1, 1, 2, 3, 6, 15, 21, 21, 21, 25, 25/26, 26/30, 33.
- Not rehearsed: U1's `git archive`, `npm ci` and `npm run build` at 39b243cc (`UNKNOWN - verify`); zsh; macOS. `grep -o` was changed to the portable `grep -oE ... | ...` form and re-checked under dash.

## Observed while rehearsing (as designed, recorded in the pack)
- `run status <id>` on a hand-edited manifest answers with an `OUT_OF_BAND_PENDING` warning and exit 0 (reads warn, writes refuse; same as compute's R-022-1). Pack L10.
- An empty folder `runs/0042-x` is invisible to step 2a and to `run status` listing, but moves the next number to 0043 (ADR-0030 d4). Pack U13.
- Two runs can be open at once (CAP-025 scope). Pack U13, L9.
- Changing `dispatch` needs a hand edit of `.capdesk/config.yaml` plus `ledger adopt --approval`; there is no config command. Pack U12.

## Board
CAP-024 Ready for UAT (2/4 to 1/4) to In UAT (1/4 to 2/4) on `grugops/planning`, owner shown as Human owner; ticket `status: in-uat`, `column: In UAT`, Board notes line added. Board re-read before the edit. Nothing merged, pushed or deployed.
