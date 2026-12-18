---
id: 20261218T225536Z-architect-design-decision-816fef2f
kind: decision
by: architect-design
at: 2026-12-18T22:55:36.312Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0011
  - ADR-0026
  - ADR-0004
  - ADR-0036
  - NFR-04
  - 433c2282
  - 57f0604c
  - 20e4e3d3
supersedes: 
seal: sha256:6014f742976acafb11c6fd7b3cae2d78dd0f1058f7991d1c801d33bfbfae8d40
---

**OWNER DECISION NEEDED (D-041-1): the S-1 fix changes an accepted ADR decision (ADR-0011 and ADR-0026). No acceptance criterion changes. The engineer waits for the owner.**

CAP-041 at 433c2282. Answers Security finding S-1 (note 57f0604c). Corrects my ruling 20e4e3d3.

## The question for the owner (D-041-1)
`capdesk adapter generate` does not check whether the book's ledger was changed outside capdesk. It then commits the ledger to git. If someone had altered the ledger, for example the text of one of your approvals, the altered copy becomes the committed one and `doctor` stops reporting it. The accepted design says this command skips that check. May we change it?

- **A. Refuse when the ledger is broken (recommended).** The command stops with `CHAIN_BROKEN`, writes nothing, and `doctor` keeps reporting it. You restore the ledger first, then run the command again. Other pending edits, such as one to `strategy.md`, still do not stop it. `ledger adopt` already works this way.
- **B. Write the files, but do not commit while the ledger is broken.** `doctor` keeps reporting the fault. But the command adds its entry to the altered ledger, and restoring the ledger then drops that entry. On a first install this leaves a book that refuses every write until you move a file out by hand.
- **C. Leave it as it is.** Security rated this HIGH and blocking, so it needs your severity override.

**Recommendation: A.** It is the only option where following `doctor`'s hint is enough to recover.

## Does it change the ADRs? Yes
- ADR-0011, guarded writer: step 2a refuses on any blocking finding, and `CHAIN_BROKEN` is first on that list.
- ADR-0011, "Exempt from step 2a": "`adapter generate`, which writes only install files (ADR-0005)." The next line is "`ledger adopt`, which is the remedy. It still refuses on `CHAIN_BROKEN`."
- ADR-0026, "Where the config check sits": "`ledger adopt` skips step 2a but keeps its `CHAIN_BROKEN` refusal (ADR-0011) at that place, before the config check. `adapter generate` skips step 2a and runs the config check at the same place."

The two commands are set side by side, and only adopt keeps the refusal. So generate's exemption covers the chain too, and A narrows it. I do not read this as a gap to fill in.

The reason given for the exemption no longer holds: since ADR-0036 decision 5 the command also writes a ledger entry and commits. That supports the change, but AGENTS.md "Approvals" still sends a changed ADR decision to the owner.

B needs the owner too. It keeps the exemption, but ADR-0004 step 5 says a write commits when `git.autocommit` is on.

## Why A and not B (probed)
Scratch builds of 433c2282 with each option, throwaway books, autocommit on, Node 26.15.1. Ledger cases: approval text changed with the hashes recomputed, last entry cut, 0 bytes.

| | A | B |
|---|---|---|
| Generate on the broken ledger | exit 2, `CHAIN_BROKEN` only; ledger and HEAD unchanged | exit 0, entry added to the broken ledger, HEAD unchanged |
| `doctor` afterwards | still `CHAIN_BROKEN` | still `CHAIN_BROKEN` |
| Fresh book: ledger restored from HEAD | `doctor` clean, generate succeeds | `FILE_UNTRACKED .capdesk/install.json`, and generate refuses with `ADAPTER_FILE_CONFLICT` |
| Generated book with `charter.md` deleted (approval case only): ledger restored | `INSTALL_DRIFT` only, and generate repairs it | clean |

With A, a pending `strategy.md` edit still lets generate run, and `doctor` still gives `OWNER_EDIT`.

## Build spec for A (only after the owner approves)
**Behaviour.** In install mode, after the lock and before the config check, run the same `outOfBandScan` as every write.
- `CHAIN_BROKEN` found: exit 2. `errors[]` holds exactly that one finding, as `doctor` gives it (message, `file`, `line` when present, and the existing hint). `warnings[]` holds the lock warnings only: no `OUT_OF_BAND_PENDING`, no `ADAPTER_ANCESTOR_FILE`. Nothing is written and the lock is released.
- Any other finding is ignored, as today.
- The refusal also comes when there would be nothing to write, and it does not depend on `git.autocommit`.
- When git cannot be read, the HEAD comparison is skipped and does not refuse, as for every write (ADR-0011 gf-arch24).

**Order.** Usage checks, `NOT_A_BOOK`, `PROFILE_DENIED`, `BOOK_LOCKED`, `CHAIN_BROKEN`, config check, target check, then as built. No new code, message or hint, so no pin in `codes.test.ts` moves.

**Code, `onLocked` in `src/core/book/writer.ts`:**
- call `outOfBandScan(root)` in every mode;
- filter: `mode === "write" ? f.blocking : f.code === "CHAIN_BROKEN"`;
- warnings: add `OUT_OF_BAND_PENDING` only when `mode === "write"`;
- `recorded`: an empty map for `"write"`, else `recordedHashes(chain)`. Install mode then trusts the entries the scan checked and no longer reads the ledger a second time;
- update the comments on `onLocked` ("runs no scan at all") and `Locked` (`findings`, `recorded`).

**S-2, same file, `copyMode`:** `old.mode & 0o777`. Needs no owner decision.

**Tests.** I drafted the chain cases (with a changed `command` field in place of the approval) and the S-2 case in scratch: all fail on 433c2282 and pass with the change.
1. `test/cli/adapter-generate.test.ts`, each case on a fresh book and on a generated book with `.capdesk/kit/charter.md` deleted:
   - the approval text of the last entry changed with its hash recomputed. Build it as: generate (for the generated book), then `ledger adopt strategy.md`, then `rewriteLine` from `test/helpers/doctor.ts` on that last line. That helper does not relink later lines, so the line must be the last;
   - the last entry removed;
   - a ledger of 0 bytes.

   Expect: exit 2; `errors` equals the `CHAIN_BROKEN` object `doctor` gave before; `warnings` is `[]`; `snapshot` (files, HEAD, commit count) unchanged; `doctor` still gives the same object.
2. Recovery, in the approval case on the generated book: `git checkout HEAD -- .capdesk/ledger.jsonl`, then generate exits 0 and `doctor` has no errors.
3. Order: broken chain and a deleted config give exactly `CHAIN_BROKEN`.
4. Nothing to write: an otherwise unchanged generated book with a broken chain gives `CHAIN_BROKEN`, not exit 0.
5. Keep the existing "a pending OWNER_EDIT does not stop it" test unedited.
6. S-2, `test/core/book/writer-short-write.test.ts`: `AGENTS.md` with owner text at `0o4755`. After generate the mode is `0o755`, `tempModes` contains `0o755`, and no recorded mode has a bit of `0o7000`. The existing recorder sees the mode before each write, so no new mock is needed.

The CAP-041 test edit E-041-3 stays right: the step 2a loop uses a pending `OWNER_EDIT`, which still does not stop generate.

**`docs/commands.md`:**
- Book checks, the paragraph "A write then goes through the guarded writer": replace "and `adapter generate` runs no scan" with "and for `adapter generate` only a broken chain refuses".
- `adapter generate`, first paragraph: replace the last sentence with "Of the out-of-band scan, only a broken chain refuses it: exactly one `CHAIN_BROKEN`, with no `OUT_OF_BAND_PENDING` warning (ADR-0011); see Recovery. Any other pending edit in the book does not stop it."
- The order line: "After `NOT_A_BOOK`, `PROFILE_DENIED`, the lock, the broken-chain check and the config check, in this order; ..."
- After "A new `CLAUDE.md` is the one line `@AGENTS.md`, with no markers." add (S-2 and A-3): "A rewritten file keeps its read, write and execute permissions and its group; when capdesk cannot set the group, the group gets no access. Set-user-ID, set-group-ID and sticky bits are not kept. An access control list (ACL) is not kept either: users it named lose their access, and the file's group can gain access it did not have. If you use one, check the file's permissions after the command and set the list again."
- Unchanged: the "A write" paragraph of Out-of-band edits and the `OUT_OF_BAND_PENDING` table row.

## ADR text, drafted and not applied
Goes in when the owner approves A, before the engineer starts.
- **ADR-0011, exempt list:** "`adapter generate`, so that a pending edit elsewhere in the book does not stop an install. (D-041-1) It still refuses on `CHAIN_BROKEN`, in the same form as `ledger adopt`, because it writes a ledger entry and commits the ledger (ADR-0036 decision 5). Committing a changed ledger would remove the HEAD copy that rule f compares with."
- **ADR-0026, the write order:** "(D-041-1) `adapter generate` keeps the same `CHAIN_BROKEN` refusal at that place, before the config check."
- Each ADR also gets a Status line naming the owner's decision note.
- BA/PM then adds the same clause to the CAP-041 scope line on the refusal order, and to the FEAT-001 and FEAT-008 lines that describe the exemption.

## Corrected limit (replaces the "Accepted limit" under choice 2 of 20e4e3d3)
My reason there, that "`doctor` reports `CHAIN_BROKEN`", was wrong: with autocommit on, the generate itself removed that report. With A built, the limit reads:

"Generate refuses a ledger whose chain is broken or that does not continue the ledger in git HEAD. Two changes stay undetectable, for every command: a valid forged entry appended at the end, and a rewritten ledger that someone also committed with git (ADR-0004 gf-arch54). Whoever does either, with a matching install record, can make generate remove an unledgered file inside the book. That person can already delete the file directly."

The rest of 20e4e3d3 stands. If the owner chooses B or C, this text must be written again.

## Criteria
- **Criterion 7 is not affected.** Its books have an intact chain, so a deleted config still gives exactly one `CONFIG_INVALID`. A deleted config is not a chain fault. Only a book with both faults now gives `CHAIN_BROKEN` first, and no criterion describes that.
- **No other criterion changes.** 3, 5, 13, 14, 15 and 18 also run on intact chains.
- With A in a scratch copy, the adapter CLI, install, crash, short-write and `ledger adopt` test files gave 98 of 99. The one failure is criterion 1(a), which needs a git checkout and my copy is not one.

## Not checked
Full suite, T1, heavy files, lint, macOS. The ACL sentence rests on Security's Linux probe.

## Next
1. The Orchestrator puts D-041-1 to the owner.
2. On A: Architect/Design applies the ADR text, BA/PM the scope lines, then the engineer builds S-1, S-2, the tests and the docs in one round.
3. Security re-checks S-1 and S-2, then QE.

I changed no code, ADR, ticket or board. The ticket worktree is clean at 433c2282.
