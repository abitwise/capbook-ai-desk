---
id: 20261218T220447Z-software-engineer-observation-98705310
kind: observation
by: software-engineer
at: 2026-12-18T22:04:47.625Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0036
  - ADR-0005
  - ADR-0011
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-14
supersedes: 
seal: sha256:93b04039dab7f0481b172d026e9834577662973800b40e6b04e18ba22493712e
---

CAP-041 is built and committed, but STOPPED on one new E-line. `test/core/codes.test.ts` fails 1 of 18 tests. The branch is not ready for a gate until that line is approved.

**Head.** 8aceb41e on `grugops/ticket-to-pr-CAP-041`, base e644e595, worktree /tmp/capdesk-cap041, clean. Not pushed, not merged, board not moved.

## The stop: new E-line (call it E-041-4)
`test/core/codes.test.ts:404` "uses upper snake case, exit 1 or 2 for errors, never 10" pins two exact lists that the plan did not name. The plan's own codes extend both. I did not edit the test.
- Line 413, warnings. Before: ends at `"WEIGHTS_UNAVAILABLE"`. After: adds `"ADAPTER_ANCESTOR_FILE"` last.
- Line 424, exit-1 codes. Before: `["INTERNAL_ERROR", "BOOK_LOCKED", "GIT_FAILED"]`. After: adds `"KIT_INVALID"` last.
- The run shows only the first failure, because the second assertion is in the same test and is never reached. Both lists and their order were read from the built registry. Both stay exact, so I read it as loosening nothing. QE/E2E decides.

## E-lines as planned (edited, for QE/E2E to approve)
- E-041-1 `test/core/codes.test.ts`: `toHaveLength(83)` to `toHaveLength(88)`; new constant `CAP041` (5 codes) in the expected list; title "the RUN_OPEN code and the AS_OF_MISMATCH code" to "the RUN_OPEN code, the AS_OF_MISMATCH code and the 5 CAP-041 codes".
- E-041-2 `test/cli/book.test.ts`: the registry pin gains `["adapter generate", true, true]` after `show`; the `mutates` list gains `"adapter generate"` before `"test write"`; `FLAG_VALUE` gains `harness: "claude-code"`.
- E-041-3 `test/cli/out-of-band-write.test.ts`: the step 2a writer filter went from excluding `ledger adopt` to excluding `ledger adopt` and `adapter generate`; `FLAG_VALUE` gains `harness`. The exemption is pinned the other way in `test/cli/adapter-generate.test.ts` ("a pending OWNER_EDIT does not stop it").

## Evidence per criterion
G = `test/cli/adapter-generate.test.ts`, L = `test/core/book/adapter-install.test.ts`.
- 1(a), 1(b), 2, 3, 4, 5, 6, 7, 8, 10, 12 to 18: G, each in a test or describe that names it. 10 and 15 share one test.
- 9: L, "criterion 9".
- 11: `test/cli/adapter-generate-determinism.test.ts`, 24 runs on 24 books, files and record byte for byte. It uses text mode, because the JSON envelope's `as_of` is the local date and so follows the clock.
- 18, size: `.capdesk/install.json` is 2445 bytes for 16 files with the shipped kit.
- Test notes cases (stale listed paths, marker states, directory, symlink, two sorted conflicts, record floor, `KIT_INVALID`): L.

## Checks run (one core, `--maxWorkers=1`)
- Each alone: `install-record` 33 passed; `adapter-install` 33 passed (9 s); `adapter-generate` 28 passed (12 s); determinism 1 passed (13 s); `book` 21 passed; `out-of-band-write` 39 passed; `codes` 17 passed, 1 FAILED (above).
- Extra, to find every new E-line in one go: 80 related light files in one run, 80 passed, 1392 tests, 379 s. Not a gate run. `codes.test.ts` was not in it.
- `eslint .`, typecheck and build: exit clean. No timeout raised or hit. No dependency, `vitest.config.ts` or heavy-file change.

## The plan's four choices, for the Architect
1. Reader shape: `core_version`, `harness`, `kit_version` must be strings when present; absent and extra keys accepted.
2. Floor: the record is trusted only when its bytes are the ledger's last recorded write of it, and a path the ledger holds is a conflict.
3. `KIT_INVALID` exits 1.
4. `ADAPTER_ANCESTOR_FILE` is the warning's name.

## Where I differ from the plan or filled a gap
- The git commit comes after the adapter files, not with the record. A failed commit is then GIT_FAILED with every file in place, and the next run has nothing left to write.
- A conflict on a ledgered record has the hint "restore .capdesk/install.json from git and run the command again". The planned "move the file out" hint loops there, because a missing record the ledger holds is refused too.
- A kit with no file at all (missing or unlistable folder) is `KIT_INVALID`, `file: kit`. Otherwise it would remove the kit a book already has.
- A listed, unchanged `CLAUDE.md` with no markers is treated as the core's whole file. Criterion 13 needs this.
- A path the listing lacks but lstat finds (another spelling on a case-folding disk) is a conflict. Not tested: it needs such a disk.
- `data.written` includes `.capdesk/install.json` when it is rewritten, so the text count does too.
- `writer.ts`: the temp-file write and its clean-up moved into one helper that both write paths use.

## Gaps, for the Architect or Tech Lead
- Crash during an upgrade: the record already holds the new hashes, so a listed file not yet rewritten reads as "changed since capdesk wrote it", and a file not yet removed is unlisted. The owner must move those files out. A first install recovers as planned.
- A ledgered record that the reader refuses (for example written by another version) has no way out through the command: git gives the same bytes back.
- An `AGENTS.md` just under 65536 bytes can pass the bound once the section is added. The next generate then refuses it.

Not checked: the full suite, T1, any heavy file, macOS. `docs/commands.md` failed `prettier --check` before this change and still does.
