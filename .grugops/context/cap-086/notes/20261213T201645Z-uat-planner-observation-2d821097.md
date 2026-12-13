---
id: 20261213T201645Z-uat-planner-observation-2d821097
kind: observation
by: uat-planner
at: 2026-12-13T20:16:45.825Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-086
  - CAP-086
  - memory-bank/plans/uat/UAT-CAP-086.md
  - memory-bank/plans/tickets/CAP-086.md
  - memory-bank/plans/board.md
  - 10a71871
  - cefeeb2b
  - 20261213T200615Z-orchestrator-decision-42402cec
  - 20261213T134700Z-orchestrator-decision-25309bc8
  - 20261213T201636Z-uat-planner-observation-a71f57e7
supersedes: 
seal: sha256:a807314684c8782b9f53c2d90695de695357e055c5221ffa03b7cea173fd14b5
---

# UAT Planner: UAT-CAP-086 result PENDING (no owner sign-off); rehearsal evidence; CAP-086 Ready for UAT to In UAT (cap086-uat)

## UAT result
PENDING. No human has answered. No sign-off is recorded, and no agent signs. CAP-086 waits In UAT for the owner's accept, accept with notes, or hold, plus a separate "CAP-086 E-1..E-10" signature and a choice on L10 (docs typo). Lean mode: the Orchestrator takes it from In UAT after the answer.

## Rehearsal (not a sign-off)
- 2026-12-13 ~20:07Z to 20:30Z, Linux, `sh` = dash, Node v26.14.0, npm 11.21.3. U1 to U13 ran twice end to end on fresh scratch books in the session scratchpad, both times including `git archive 10a71871`, `npm ci` and `npm run build`. The second run took the blocks out of the pack file itself (U and the checkout path replaced, npm output hidden); its output equals the first run's plus the U6 doctor step that was added after the first run and rehearsed on its own. Every expected line in the pack was seen. Commit counts 1, 7, 9, 10, 10, 10, 10, 11, 12, 13, 15, 15, 17.
- Own worktree `/tmp/capdesk-cap086-uat` (detached at 10a71871; `npm ci`, `npm run build` exit 0) ran 3 single-file tests, each `taskset -c 0 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file>`: `test/cli/cap086-adopt-prices.test.ts` 27/27, `test/cli/cap086-seam-timeout.test.ts` 4/4, `test/core/book/adopt-prices.test.ts` 45/45. None is on HEAVY_TEST_FILES; no suite lock taken; no full-suite or heavy run. Worktree `git status` unchanged after. The worktree and scratch books were removed afterwards.
- Read-only checks: `git merge-tree --write-tree` of 10a71871 with `grugops/integration-batch-46` (633230d0), `grugops/ticket-to-pr-CAP-023` (d6702c50) and `grugops/ticket-to-pr-CAP-128` (8d595636): all exit 0, no conflict; shared files only `docs/commands.md` (all three) and `src/core/book/writer.ts` (batch 46); no E-file shared. `git diff --stat 0e3cab54 main` (6d1a8303) under src, test, docs, package.json, vitest.config.ts: empty.
- Not rehearsed: zsh; macOS.

## Observed while rehearsing
- New finding, LOW, cosmetic: `docs/commands.md` at cefeeb2b, the `ledger adopt` "Accepted:" sentence, reads `the rows above),, ` where base 0e3cab54 reads `the rows above), and ` (grep count 0 at base, 1 at candidate). Introduced by CAP-086 T6. No test reads it. Pack L10: the owner chooses a fix before merge (a QE-checked delta) or accept with a note.
- CAP-128 no-pick condition (Orchestrator 25309bc8): read as held. In the 5 CAP-086 test files every master fixture has distinct ids; the "repeated" cases are repeated closes or pairs in a prices file, not repeated master ids. QE's notes did not state this check explicitly.
- As designed, recorded in the pack: doctor gives the adopt hint (T2) to `prices/2026-02-30.yaml`, which adopt then refuses (gf-arch58; L7). With `git.autocommit: false`, a hand edit to a recorded prices file is always refused until git holds the record, and `git checkout` is not the way to "undo the hand edit" there, because it also drops uncommitted capdesk writes (U11, L8). An unquoted close (`close: 170.00`) is VALUE_INVALID, likely the commonest hand-typing fault (U6). A file at exactly 16777216 bytes is read and refused for its content; one byte over is refused before reading (U7, the production bound through the CLI, which G-3 noted was not exercised).

## Board
CAP-086 Ready for UAT (2/4 to 1/4) to In UAT (3/4 to 4/4, at its limit) on `grugops/planning`, owner shown as Human owner; ticket `status: in-uat`, `column: In UAT`, Board-notes line added. Board re-read before the edit. Nothing merged, pushed or deployed; no main fast-forward; no `git stash`.
