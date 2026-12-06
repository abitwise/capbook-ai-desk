---
id: 20261129T104544Z-security-nfr-decision-8ec321b2
kind: decision
by: security-nfr
at: 2026-11-29T10:45:44.112Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
supersedes: 
seal: sha256:88550aec42ff2a571b26ac7082eac4b317abca72bccf27f0d9a0f245b8636335
---

Security/NFR re-check of CAP-007 (subtask cap-007-sec3, Workflow 04 In Security/NFR), 2026-11-29. It re-checks my review 20261128T231407Z-security-nfr-decision-7df29340 (R1 required, R2 ruling). This is a re-run after a session crash. Nothing from the crashed attempt was used.

Result: PASS (in role terms PASS_WITH_RISKS). No required fix remains. R1 is closed and R2 matches my ruling. Four new risks are rated low or informational, and the owner accepts them. Under the owner's delegation (20261129T100240Z-orchestrator-decision-ecadf64c) the Orchestrator may record that acceptance for low items. CAP-007 can go to Ready for UAT once that acceptance is recorded.

Inputs read:
- the owner's answers 20261129T100240Z-orchestrator-decision-ecadf64c (R2 fix now; K1 and K3-K8 accepted; K2 accepted until CAP-061);
- engineer notes 20261129T101041Z-software-engineer-decision-220944f6 and 20261129T101044Z-software-engineer-observation-309d01f5;
- the Tech Lead acceptance 20261129T101433Z-tech-lead-decision-2f04ef20 and its "For Security" list;
- QE 20261129T102012Z-qe-e2e-observation-01e8269f (G1-G5).

Code was read with git show and git diff ff1d081..2aa9217 (71f7a75, a6b8fff, 2aa9217), read-only. Probes ran in a detached scratch worktree at 2aa9217, which is now removed. Nothing was committed or pushed. The board, the tickets and the queue were not edited.

## Gate at 2aa9217 (Linux, Node v26.12.1, git 2.53.0, after npm ci)
- lint 0, typecheck 0, build 0, check-licences ok.
- vitest (JSON reporter): 1139 total, 1139 passed, 0 failed, 0 pending, 0 todo.
- Test integrity: `git diff ff1d081 2aa9217` is empty for test/cli/book-sec.test.ts, test/core/book/writer-qe.test.ts, writer-qe-gaps.test.ts and writer-qe2.test.ts. 2aa9217 adds only test/cli/book-qe3.test.ts.
- Not run: macOS and Node 24.11 (CAP-004 CI matrix): UNKNOWN - verify. That covers O_NOFOLLOW/ELOOP on macOS and the R2 tests on APFS.

## R1: CLOSED
- The bar was my two red tests in test/cli/book-sec.test.ts, unchanged since ff1d081. Both pass at 2aa9217: `npx vitest run test/cli/book-sec.test.ts` gives 2 of 2.
  - At ff1d081 they failed: exit 1 with the outside ledger and lock written, and exit 0 with the outside file appended.
- Code checked:
  - notABook (open.ts) lstats `.capdesk` (isDirectory) and `.capdesk/ledger.jsonl` (isFile), so a symlink at either fails. The book root is not lstat-checked, which is correct.
  - bookGate runs notABook first for every opensBook spec.
  - loadConfig lstats config.yaml (isFile), with a fixed message and no field. The writer calls it under the lock too.
  - H3: readLedger and appendEntry open with O_NOFOLLOW.
- Probe at the CLI: `.capdesk` symlinked to an outside copy gives NOT_A_BOOK exit 2, and the outside ledger is unchanged.
- NFR-14 "no core write lands outside the book root" holds for every path that passes bookGate.
- Accepted engineer behaviour change: a config path that is a directory gives CONFIG_INVALID (exit 2) instead of INTERNAL_ERROR. That is safer, not weaker.

## R2: MATCHES THE RULING
paths.ts spellingFault does what 7df29340 ruled, and nothing weaker:
- Fold: it drops U+200C-U+200F, U+202A-U+202E, U+206A-U+206F and U+FEFF, then applies toUpperCase().toLowerCase().
- NTFS: it cuts at the first ':' and strips trailing dots and spaces. It refuses `.git` or `git~1` in any segment.
- Reserved: a path equal to, or under, `.capdesk/ledger.jsonl`, `.capdesk/lock`, `.capdesk/lock.break` or `.capdesk/scratch` is refused. scratch itself is refused too.

I compared it with git's verify_path, is_ntfs_dotgit and is_hfs_dotgit. On ASCII it refuses every segment git refuses, so no path the writer accepts is one git refuses (the jam is closed). Where it goes further (dotless i, trailing-dot aliases of reserved names) it is stricter. That is harmless, and QE's 26-name sweep found no false refusal of a real name.

My spot probes through pathProblems:
- refused: `.GIT/x`, `.Git./x`, `GIT~1 /x`, `git~1:x/y`, `.git<U+200C>./x`, `<U+FEFF>.git/x`, `.capdesk/LEDGER.JSONL`, `.capdesk/ledger.jsonl ` (trailing space), `.capdesk/lock<U+200D>`, `.capdesk /lock`, `.capdesk/scratch:s/x`, `.capdes<U+212A>/lock`;
- allowed, as git also allows them: `.git<U+200B>/x` (not in git's ignorable set), `.git<U+0307>/x`, `a/ /b`, `a/.../b`.

## Corrected writer residual (Tech Lead correction, QE G3 by race): ACCEPT WITH A DEADLINE. Severity low today. If the deadline is missed it reopens R1, which is high.
- Measured: a core caller that skips bookGate, with `.capdesk` symlinked to an outside copy of the directory:
  - applyChanges took the lock and read the ledger through the link;
  - it appended one entry to the outside ledger (1 line to 2 lines);
  - it released the lock, then returned GIT_FAILED.
- O_NOFOLLOW guards only the last segment, as the Tech Lead corrected.
- The same book through the CLI gate gives NOT_A_BOOK exit 2.
- Why accept: nothing reaches it today.
  - On this branch DEFAULT_COMMANDS holds only `init`, which has opensBook false. init lstat-refuses an existing `.capdesk` (BOOK_EXISTS) and creates `.capdesk` itself.
  - No non-test code calls applyChanges, readLedger, appendEntry or takeLock on an existing book, and src/index.ts exports nothing.
- Deadline (wording for the risk record): "Before any change merges that lets core code open an existing book without going through the CLI bookGate. That means the first of:
  - (a) a non-test caller of applyChanges, writeChangeSet on an existing book, readLedger, appendEntry or takeLock that is not reached only through a CommandSpec with opensBook: true;
  - (b) a CommandSpec with mutates: true and opensBook: false, other than init;
  - (c) an unattended, scheduled or monitor-profile run;
  - (d) a src/index.ts export of any of those functions.
  The ticket that brings it carries the fix in its plan. applyChanges (and any other core entry that opens an existing book) runs the notABook check before takeLock and returns its NOT_A_BOOK errors. A core test has `.capdesk` symlinked to an outside copy and asserts the outside directory is byte-unchanged: no ledger line, no lock and no guard. If such a change reaches review without this, Security/NFR blocks it at high (R1)."
- Proposed risk owner: Olger Oeselg (owner). Low, so the Orchestrator may apply the delegation.

## QE G3: inside owner risk K4. Low, already accepted.
- G3 is a `.capdesk` swapped for a symlink after the gate. That needs a writer acting as the owner at the same time, which is the K4 TOCTOU class.
- The writer re-check above narrows the window but cannot close it, because Node has no openat.
- The Orchestrator should add one line to the K4 record: K4 covers the gate-to-writer swap of `.capdesk` and an ELOOP between readLedger and appendEntry (QE G2). No new acceptance is needed.

## QE G1: INTERNAL_ERROR carries Node's raw ELOOP text with the book's absolute ledger path. ACCEPT. Severity informational (low).
- It is reachable only in the K4 race window.
- The path is the book's own: the caller supplied it with --book or as the working directory. It is not the symlink target. QE asserted that no outside content or outside path reaches the output.
- This is how CAP-001's INTERNAL_ERROR already behaves for any thrown error (readThrown echoes err.message, and the stack goes to stderr). The ADR-0007 fixed-message rule does not cover INTERNAL_ERROR. So it is not new exposure from this change.
- No deadline. Pointer for the Architect's next ADR-0007 amendment: decide whether INTERNAL_ERROR keeps only err.code plus a book-relative path.
- Proposed risk owner: the owner. The Orchestrator may apply the delegation.

## QE G4: `.g<U+0130>t` is not refused. ACCEPT. Severity low.
- This matches my ruling and git's is_hfs_dotgit. JS lowercases U+0130 to `i` plus U+0307, so the fold does not produce `.git`.
- Linux probe: writing `.g<U+0130>t/config` is ok, git status is clean, and `.git/config` is untouched. So on Linux it has no effect.
- macOS: unclear whether a case-insensitive APFS or HFS+ volume folds U+0130 to `i` and aliases `.git`. UNKNOWN - verify.
- Condition: the macOS CI job runs one writer test that writes `.g` + String.fromCodePoint(0x130) + `t/config` and asserts `.git/config` is byte-unchanged. If it aliases there, the fold maps U+0130 to `i` before compare.
- Deadline: my original R2 deadline. That is before the first command that puts caller or agent text into a path segment (runs/<id>/proposals/<name>, artifact submit, CAP-017 imports).
- Proposed risk owner: the owner. The Orchestrator may apply the delegation.

## New: N1, `.capdesk/lock` is read through a symlink and can hang the command. ACCEPT WITH A DEADLINE. Severity low (availability only).
- What: create() uses "wx" and never follows a link. But when the lock exists, readLock (lock.ts) and releaseLock read it with readFileSync, which follows a symlink and reads to EOF.
- Measured:
  - `.capdesk/lock` linked to a FIFO: the write hung until a 15 s timeout.
  - Linked to `/dev/stdin`, a path every machine has, while stdin is an open pipe (how an agent harness spawns capdesk): it hung until a 10 s timeout.
  - The same with stdin closed: BOOK_LOCKED.
  - Linked to an outside regular file holding a marker: BOOK_LOCKED, the marker not in the output, the outside file unchanged, and the link left in place.
- Reach: git stores symlinks, so a pulled commit can carry `.capdesk/lock`. The book's .gitignore lists `.capdesk/lock`, but a tracked entry overrides that. capdesk itself never commits it, because the path is reserved. `/dev/zero` as a target should exhaust memory the same way (not run, to protect the host): UNKNOWN - verify.
- Impact: every write in that book hangs or fails with BOOK_LOCKED. Nothing is written, no lock is held, and nothing leaks. An interactive owner sees the hang and removes the link. It would matter in an unattended run, where no one is watching.
- Missed in my first review: I passed the lock on `wx` without checking the read side.
- Fix direction: readLock opens with O_RDONLY|O_NOFOLLOW|O_NONBLOCK, checks fstat isFile and reads at most a small bound. Anything else is BOOK_LOCKED with the fixed hint. Doctor (CAP-008) reports a lock or guard that is not a regular file.
- Deadline: the same trigger as the writer residual, and at the latest before the first unattended, scheduled or monitor-profile run. It can ride in the same change.
- Proposed risk owner: the owner. Low, so the Orchestrator may apply the delegation.

## Unchanged and still holding from 7df29340
- Command injection into git, change-set traversal, lock correctness, secrets and disclosure, failure codes: PASS, and nothing in this diff touches them.
- K1, K3-K8 (owner-accepted) and K2 (until CAP-061) stand as recorded.
- ASVS L1 surface: V1.2.5, V1.3.2, V2.2.1, V2.2.2, V5.3.2. V5.3.2 now passes for every path that passes bookGate.
- NFRs: NFR-14 passes (with the residual deadline above), NFR-03, NFR-10 and NFR-04 as before.
- compliance_regime is empty, and this change adds no new exposure of the book's data. No hand-off to the Compliance Officer.

## Pointers (no action from this role)
- Architect: record the R2 ruling in ADR-0004 rule e and item 3e, replacing `UNKNOWN - verify`. CAP-008's chain path check uses the same spelling function; exposing spellingFault is a CAP-008 plan item. Add "or not a regular file" to ADR-0026 line 101 (Tech Lead pointer).
- The `.capdesk/state.yaml` first-reader pointer stands: lstat or O_NOFOLLOW, as for config.yaml.
- The three human-run PR records from the plan are still owed.

Evidence: scratch script /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec3/probe.mjs, output sec3/probe-out.txt (scratch, not committed).

Next: the Orchestrator records owner acceptance of the writer residual, N1, G1 and G4 under the delegation, and adds the K4 line. Then CAP-007 can move In Security/NFR -> Ready for UAT for the UAT Planner. Security/NFR asks for no further re-review of CAP-007.
