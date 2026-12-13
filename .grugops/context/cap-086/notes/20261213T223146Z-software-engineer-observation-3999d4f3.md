---
id: 20261213T223146Z-software-engineer-observation-3999d4f3
kind: observation
by: software-engineer
at: 2026-12-13T22:31:46.938Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - UAT-CAP-086
  - ADR-0009
  - branch:grugops/ticket-to-pr-CAP-086
  - branch:grugops/qe-CAP-086
  - commit:58c767fe
  - commit:e79ff211
  - 20261213T222900Z-orchestrator-decision-99d13cd1
  - 20261213T222850Z-orchestrator-decision-39721050
  - f31ae033
supersedes: 
seal: sha256:859e04315d0146690616cb73d96865689a3186b28bf89c6b3b31f5a9839c8224
---

# Engineer (cap086-dev2): CAP-086 L10 + F-1 docs fix at 58c767fe, merged into QE branch at e79ff211

Routed by Orchestrator 99d13cd1 item 1; owner decisions 39721050 ("F-1 ok; L10 fix before merge").

## Change (docs-only, `docs/commands.md`, 2 lines changed)
- Product branch `grugops/ticket-to-pr-CAP-086`: cefeeb2b -> **58c767fe** (one commit).
- (a) L10: `ledger adopt` "Accepted:" sentence `the rows above),, ` -> `the rows above), and ` (base read checked against `git show 0e3cab54:docs/commands.md`).
- (b) F-1: under `instruments set`, after the partial-upsert sentence ("... and nothing is deleted."), added verbatim: "Replacing an entry may change its `currency`. Recorded closes keep the currency they were written in."
- No other change.

## QE branch
- `grugops/qe-CAP-086`: 10a71871 -> **e79ff211** (normal merge commit of 58c767fe; parent 1 = 10a71871). Diff vs 10a71871 is the same 2 lines of `docs/commands.md`. UAT candidate = e79ff211.

## Checks (Node v26.14.0, worktree /tmp/capdesk-cap086 at 58c767fe)
- All 15 test files that read `docs/commands.md` (`grep -rl commands.md test/`; none on HEAVY_TEST_FILES), each run singly as `taskset -c 0 npx vitest run <file>`: all exit 0, 224/224 tests (approval-surrogate-qe 14, cap009-qe 11, cap010-qe3 6, cap086-hints 11, cap097-docs 8, cap105-hints 17, cap105-qe 30, cap107-chain-hint 14, cap107-replace-refs 3, cap116-docs 3, commit-check 6, contract-qe 9, positions-import 63, codes 18, escape-source 11).
- `npx prettier --check docs/commands.md`: warns, pre-existing and unchanged (180 diff lines at cefeeb2b and at 58c767fe, table column widths only; AGENTS.md notes no `.prettierignore` / format-all is UNKNOWN). No markdown linter in the repo.

## Not checked
- No full-suite or heavy-file run (CAP-128 holds the suite lock; docs-only change). Tests were run on the product worktree, not on the QE merge head (QE head adds only `test/cli/cap086-qe.test.ts`, not re-run). QE delta check is a separate task. Nothing pushed; main untouched; no stash.
