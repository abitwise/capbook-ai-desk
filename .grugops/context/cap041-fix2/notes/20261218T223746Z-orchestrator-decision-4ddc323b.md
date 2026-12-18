---
id: 20261218T223746Z-orchestrator-decision-4ddc323b
kind: decision
by: orchestrator
at: 2026-12-18T22:37:46.394Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - 9c40f68b
  - ab4285be
supersedes: 
seal: sha256:7bd4f814fedb0605dfe698529bba81a9ea98ca6365038a596ae934f6df5cc550
---

Routing: CAP-041, fix code review findings F1, F2 and F4.

**Inputs.** Review 9c40f68b (context `cap041-review`), `Review: changes` at ab4285be. It gives the cause, the probe and the fix for each finding.

**Task.** Worktree /tmp/capdesk-cap041, branch `grugops/ticket-to-pr-CAP-041`, on ab4285be.
- **F1 (HIGH, blocks):** in `src/core/book/writer.ts`, write every byte or throw before the rename. Every command that writes a book file uses this function, so keep its other behaviour. Test a partial write that then continues, and one that cannot finish: the old file stays byte-identical, the command does not report success, and no temp file is left.
- **F2 (MEDIUM):** rewriting a present `AGENTS.md` or `CLAUDE.md` keeps its mode. Never let the temp file be readable by more users than the original, not even for a moment. Test 0600. Ledgered book files keep today's behaviour.
- **F4 (LOW):** the one sentence in `docs/commands.md`.

**Out of scope.** F3 (Architect ruling), F5, F6, and the same unchecked write in `ledger.ts:182` and `lock.ts:64` (BA/PM cuts follow-ups). Report it if F1's fix makes a shared helper the simpler choice, but do not change those two files here.

**Limits.** No existing test line changes beyond E-041-1 to E-041-4; a new one is a stop. No full suite and no heavy file. Run each file you change alone and the light files that import `writer.ts`, with lint, typecheck and build.

**Hand-back.** One note in this context (`cap041-fix2`), written from the main checkout, with the head commit and each new test red without its fix. Then run `claim.js done cap041-fix2` there. Do not push, merge or move the board.
