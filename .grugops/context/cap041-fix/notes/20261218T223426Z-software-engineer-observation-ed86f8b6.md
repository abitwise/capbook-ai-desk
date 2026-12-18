---
id: 20261218T223426Z-software-engineer-observation-ed86f8b6
kind: observation
by: software-engineer
at: 2026-12-18T22:34:26.300Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0036
  - ADR-0005
  - ADR-0011
  - 20e4e3d3
  - 98705310
supersedes: 
seal: sha256:8cf1a3614f1851e3ab50de9a5720c0e47065eae59550a2a583d7a507e78677d6
---

CAP-041: the Architect's R1 to R3 and the E-041-4 edit are built and committed. No known test fails. Next: QE/E2E on E-041-1 to E-041-4, then code review and Security/NFR.

**Head.** ab4285be on `grugops/ticket-to-pr-CAP-041`, one commit on 8aceb41e, worktree /tmp/capdesk-cap041, clean. Not pushed, not merged, board not moved.

## What changed, and the proof
Each fix was switched off in turn and the test file run again. C = `test/core/book/adapter-crash.test.ts` (new, light), I = `test/core/book/adapter-install.test.ts`.
- **R1, crash during an upgrade.** `applyInstall` now clears, writes the record with its ledger entry, writes the files, then commits. The check phase names the present paths to clear; a marker file being rewritten is never one. C has 4 tests: the exact order of calls; a fault at each of the 2 removals and 3 renames, then a rerun; a fault at the ledger append; a fault at the `AGENTS.md` rename.
  - Fix off: 3 of 4 red. The ledger-append test stays green, because it pins a path that already recovered.
  - Marker files cleared too: the `AGENTS.md` test is red.
- **R2, a refused record.** An absent record lists nothing, also when the ledger holds it. Every record conflict has the one new hint.
  - Absence refused again: 2 red. Old hint back: 3 red.
  - The "deleted" and "misshapen" rows of the old table in I are replaced by the Architect's two cases.
- **R3, the 65536 bound.** A marker file whose merged result is larger is one `ADAPTER_FILE_CONFLICT`.
  - Check off: 2 red, one per marker file. Off by one (exactly 65536 refused): the same 2 red.
- `docs/commands.md`, `adapter generate`: steps 4 and 5 and the write order. I also added what to do when a run stops between the record and its ledger entry.

## The four E-lines, final text (QE/E2E approves; I do not)
- **E-041-1** `test/core/codes.test.ts`: `toHaveLength(83)` to `toHaveLength(88)`; new constant `CAP041` = `ADAPTER_TARGET_REFUSED`, `ADAPTER_FILE_CONFLICT`, `HARNESS_UNAVAILABLE`, `KIT_INVALID`, `ADAPTER_ANCESTOR_FILE`, and `...CAP041` in the expected list; the title's end "the RUN_OPEN code and the AS_OF_MISMATCH code" to "the RUN_OPEN code, the AS_OF_MISMATCH code and the 5 CAP-041 codes".
- **E-041-2** `test/cli/book.test.ts`: `["adapter generate", true, true]` after the `show` row; `"adapter generate"` before `"test write"` in the `mutates` list; `harness: "claude-code"` in `FLAG_VALUE`.
- **E-041-3** `test/cli/out-of-band-write.test.ts`: the writer filter gains `s.name !== "adapter generate"` beside `s.name !== "ledger adopt"`; `harness: "claude-code"` in `FLAG_VALUE`. `test/cli/adapter-generate.test.ts` pins the exemption.
- **E-041-4** `test/core/codes.test.ts`, "uses upper snake case, exit 1 or 2 for errors, never 10": the exact warning list gains `"ADAPTER_ANCESTOR_FILE"` last; the exact exit-1 list goes from `["INTERNAL_ERROR", "BOOK_LOCKED", "GIT_FAILED"]` to `["INTERNAL_ERROR", "BOOK_LOCKED", "GIT_FAILED", "KIT_INVALID"]`. Prettier wraps the second over several lines.

No other test line that existed before this ticket changed.

## Checks run (one core, `--maxWorkers=1`)
- Each alone: C 4 passed (6 s); I 34 passed (14 s); `codes` 18 passed (6 s).
- The light files that import `adapter.ts` or `writer.ts` (`vitest related`, `--project light`), in one run on the committed head: 263 files, 4424 tests, all passed, 1195 s with core 0 shared. Not a gate run.
- `eslint .`, typecheck and build: exit 0. No timeout raised; no dependency, `vitest.config.ts` or heavy-file change.

## Gaps
- **A later core version that changes the one-line `CLAUDE.md`.** If that upgrade dies after the record and before the `CLAUDE.md` rename, the rerun no longer knows the old file as capdesk's own and appends the marked section below the old text. The command succeeds and `doctor` should be clean, but the old line stays. Read from the code, not run. It cannot happen while the line stays `@AGENTS.md`.
- **After a deleted record, an unmarked `CLAUDE.md` gets the marked section too,** so `@AGENTS.md` appears twice. This is the marker rule as ruled.
- **The fault tests throw an error; they do not kill the process.** A real kill can also leave a `.capdesk-tmp` file and the lock. Not tested here.
- For Security/NFR, from the Architect's note: the trust floor does not check the ledger chain, and a rewritten `.claude/settings.json` is absent for a moment.

Not checked: the full suite, T1, any heavy file, macOS. `docs/commands.md` still fails `prettier --check`, as it did before this ticket.
