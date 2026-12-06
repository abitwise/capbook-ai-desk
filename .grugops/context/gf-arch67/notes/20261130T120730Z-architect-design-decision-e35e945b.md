---
id: 20261130T120730Z-architect-design-decision-e35e945b
kind: decision
by: architect-design
at: 2026-11-30T12:07:30.665Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - ADR-0011
  - ADR-0012
  - CAP-097
supersedes: 
seal: sha256:5882c73d28267d053151c07067b2931ed931d236e8c5701370531f864f8792b5
---

Architect/Design, subtask gf-arch67, 2026-11-30. Rules the four LOW follow-ups from the CAP-097 Security/NFR review (context `cap-097`, note 20261130T115357Z-security-nfr-decision-a406d14a) and the CAP-097 QE review (note 20261130T114432Z-qe-e2e-decision-d000e758). Code was read at local main 3b1fe93 (`src/core/book/git.ts`, `writer.ts`) and at CAP-097 head 56bcada (`scan.ts`, `adopt.ts`, `config.ts`, tests). The ADR edits are marked "(gf-arch67)" in ADR-0004, ADR-0011 and ADR-0012, and the rules live there. This note does not restate them. No ticket, board or code was edited.

## Rulings
1. **R-S4 (ADR-0004): a check after the commit.** Within the rules; the owner is not needed.
   - Measured with git 2.53.0 in a scratch repository: a pathspec commit (`git commit -- <paths>`) reads the work tree again at commit time.
     - Bytes staged with `hash-object -w` plus `update-index --cacheinfo` were replaced by a later edit of the file.
     - So neither of Security's two options closes the window: staging the written bytes, or checking the staged blob before the commit.
   - The rule:
     - After `git commit` exits 0, `commitBook` checks every scope path against the replayed ledger. This is doctor's `UNCOMMITTED` test, read through `gitRead`, so the 10 s limit, `SIGKILL` and `GIT_NO_LAZY_FETCH` apply.
     - A mismatch, or a check read that fails or times out, gives `GIT_FAILED` (exit 1) with a second fixed pair. Message: `git could not confirm that the commit matches the ledger`. Hint: `a file may have changed while capdesk committed it; run capdesk doctor`.
     - Nothing is reset, amended or committed again.
   - Writers touched: every writer that commits, because `commitBook`'s only caller is `writeChangeSet`. That covers `init`, `applyChanges` and `applyChangesOrUnchanged` (the positions store) and `ledger adopt`. There is no check under `git.autocommit: false`.
   - Residual: the check detects the race; it does not prevent it. The `UNCOMMITTED` hint's "the next write that commits includes it" stays untrue for a path after a mismatch; "or commit it with git" works. Recorded, not fixed (the cost would grow with the book).
2. **R-S5 (ADR-0012): accepted as is, no ticket.** Within the rules: it is the declaration residual ADR-0012 already accepts.
   - No `--expect-sha`, and doctor shows no sha.
   - With R-S4's check, the adopt commit, the ledger sha and the approval item hold the same bytes, or the write exits 1. That gives an exact after-the-fact review.
   - `--expect-sha256` is kept as an owner proposal. Best placed next to CAP-039's ask-rule gate on adopt (R-S1a).
3. **H1 (ADR-0011): a doctor hint change, warranted.** Within the rules; the owner signs off on the moved test lines by name.
   - `FILE_MODIFIED` at `strategy.md` (always a file that cannot be hashed) gets its own fixed ASCII hint: `make it a readable regular file and run capdesk doctor again, or restore it from git, which discards any unrecorded edit`.
   - The hint does not name adopt, so the gf-arch58 rule and the count of four adopt-naming hints are unchanged.
   - The adopt not-regular row is unchanged, so the CAP-097 lines the owner is signing do not move again. Residual: an owner who runs adopt before doctor is offered restore or move first.
4. **G2 (ADR-0011): the config `FILE_MODIFIED` hint changes value.** Within the rules; owner sign-off by name on the moved lines.
   - New value (`MODIFIED_ADOPT_HINT`, the T3 of CAP-097's tests): `restore it from git, or fix any fault listed for the file, then record it with capdesk ledger adopt`.
   - `CONFIG_INVALID` gets no hint. Adding one was rejected: about 130 references in 33 test files.

## Ticket shape (for BA/PM; this note edits no ticket)
- **Ticket 1: R-S4.** P2, size S to M. Deadline: before EPIC-001 closes.
  - It does not depend on CAP-097 and can branch from 3b1fe93 or later.
  - Code: `git.ts` (`commitBook`). Docs: the `GIT_FAILED` text.
  - New tests are listed in ADR-0004 Consequences (gf-arch67): a hook that edits a path and runs `git add`, an adopt race through an fs hook, a delete, a check-read failure, and the clean case.
  - No existing assertion is expected to move. `UNKNOWN - verify`: a test that builds a ledger naming bytes not on disk and expects a commit to succeed would move. The Tech Lead greps for that.
- **Ticket 2: H1 and G2 together.** P3, size S.
  - It comes after CAP-097 merges. Deadline: before CAP-086 or CAP-089 enters development, because each adds its class to the config hint.
  - Code: `scan.ts` only. Docs: the doctor `FILE_MODIFIED` line.
- **Existing test lines moved by ticket 2.** Line numbers are at 56bcada, and the Tech Lead re-reads them after the merge. Each is value-only and needs the owner's sign-off by name:
  - H1: `test/cli/cap097-hints.test.ts:162` and `test/core/book/cap097-adopt-untracked.test.ts:270`.
  - G2: `test/helpers/cap097.ts:18` (the T3 value; the T3 users follow it without a line edit), `test/cli/cap008-doctor-qe.test.ts:290`, `test/cli/doctor.test.ts:790` and `test/cli/out-of-band-read.test.ts:116`.
  - Six lines in total.

## Open
- `UNKNOWN - verify`: whether any written file can be larger than `gitRead`'s 64 MiB limit, which would fail the R-S4 check closed. The blob-id shortcut avoids that read. Tech Lead, at plan time.
- `UNKNOWN - verify`: whether the CAP-086 and CAP-089 class refusals carry `file`, which the new config hint text relies on. Their tickets.
