---
id: 20261129T113332Z-security-nfr-decision-de1895b0
kind: decision
by: security-nfr
at: 2026-11-29T11:33:32.606Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - NFR-14
  - NFR-10
  - NFR-03
  - ADR-0004
  - ADR-0006
  - ADR-0026
  - 9ad00c7
  - 20261129T112637Z-qe-e2e-observation-43138bfa
  - 20261129T104544Z-security-nfr-decision-8ec321b2
supersedes: 
seal: sha256:abd8cf655399b5ecb03093b5f61d716aed7cc7f0bc4075b961516eb7f48b5cf1
---

Security/NFR review of CAP-015 (subtask cap-015-sec, Workflow 04 In Security/NFR), 2026-11-29. Scope: grugops/ticket-to-pr-CAP-015, acfd594..9ad00c7 (16a237e, 94d98fd, 9e789b4, 3bf0359, plus the QE test commits 34646d1, 11fc67b, 9ad00c7). CAP-007 itself is out of scope here; it has its own delta check, cap-007-sec4.

## Result: PASS_WITH_RISKS
No required fix blocks CAP-015. With security.block_on: high, nothing found here blocks: one risk is medium, four are low, two are informational.
- The writer and the lock keep their integrity after the refactor.
- Reads and writes are path-safe: no symlink is followed and nothing is written outside the book.
- Immutability holds. Head integrity holds, with G1 and N2 as the open items.
- G1 is MEDIUM. The fix belongs in the core (store.ts), not in a caller contract. I recommend it rides in the rebase CAP-015 already owes. See the ruling below.
- Every risk below needs the owner's acceptance. Each one is low, medium or informational, so the Orchestrator may apply the owner's delegation.

Inputs read:
- Tech Lead plan 20261128T234714Z-tech-lead-decision-36c74e48;
- engineer 20261129T111121Z-software-engineer-observation-6d020053;
- QE 20261129T112637Z-qe-e2e-observation-43138bfa;
- Orchestrator 20261129T112723Z-orchestrator-observation-51548860;
- ADR-0004 (gf-arch24, gf-arch29), ADR-0006 (gf-arch22, gf-arch24, gf-arch25), ADR-0026 and NFR-14;
- my CAP-007 reviews 20261129T104544Z-security-nfr-decision-8ec321b2 and 20261129T112757Z-security-nfr-decision-0d856c4a.

Code was read read-only with git show and git diff. Probes ran in a detached scratch worktree at 9ad00c7, which is now removed. Nothing was committed or pushed. The board, the tickets and the queue were not edited.

## Gate at 9ad00c7 (Linux, Node v26.12.1, fresh npm ci)
- lint 0, typecheck 0, build 0, check-licences 0.
- vitest JSON: 1519 total, 1519 passed, 0 failed, 0 pending, 0 todo.
- CAP-007's tests are byte-unchanged. `git diff --stat acfd594 9ad00c7` is empty for src/cli, test/cli and test/core/book/{writer,writer-qe,writer-qe-gaps,writer-qe2,lock}.test.ts.
- Not run: macOS and Node 24.11: UNKNOWN - verify (CI matrix). That covers O_NOFOLLOW/ELOOP, the FIFO cases and lstat on APFS.

## Writer and lock integrity after the refactor: PASS
- applyChanges keeps its signature and its step order: profile check, takeLock, config, build, then writeChangeSet. The lock is released in `finally` on every path, because onLockedBook holds the try/finally. The lock-fail and profile-deny returns have the same shape as before.
- applyChangesOrUnchanged returns `{ok: true, entry: null}` only on an explicit `{unchanged}` from the build. That path writes nothing, appends no ledger entry and makes no git call. A `{errors}` result or a Map goes to the same writeBuilt as applyChanges.
- NO_CHANGE is decided against a head that was read under the lock, found intact by its hash and parsed against schema 1. So a tampered head can never produce a false NO_CHANGE.
- Probe P6: a build that throws leaves no lock and an unchanged snapshot. Readonly gives PROFILE_DENIED.
- The writer's checks still guard the new change set, because both paths go through writeChangeSet: pathProblems, conflict and IMMUTABLE/FILE_IMMUTABLE.

## Path safety (symlinks, out-of-book): PASS
- read.ts:
  - every component must appear byte for byte in its parent's listing, which defeats case and normalisation aliases;
  - every component before the last must be a real directory by lstat;
  - the open uses O_RDONLY|O_NONBLOCK|O_NOFOLLOW, and fstat must say isFile;
  - messages are fixed and errno is checked as ASCII.
  This meets ADR-0006 gf-arch24 and the CAP-007 H2 pointer for state.yaml.
- The ADR-0004 gf-arch24 residual (a parent swapped for a link between the listing and the open) is stated in the file header. It is the K4 TOCTOU class, which is already accepted.
- Write paths are built only from regex-checked digits and hex: `positions/<NNNN>-<id16>.yaml` and the constant `.capdesk/state.yaml`. Probe P3: an account `../../x` plus LF is stored under `positions/0001-<hex>.yaml`. No book text reaches a path.
- QE showed that positions/ symlinked out of the book gives PATH_REFUSED, with nothing written outside.

## Immutability and head integrity: PASS, with G1 and N2
- The FILE_IMMUTABLE test passes (criterion 2).
- nextNumber is max+1 and is computed under the lock, so a new name cannot collide with an existing one.
- readVersion uses no figure from a file that is not intact. FILE_MODIFIED comes before FILE_MISSING (R2).

## Writer residual (CAP-007 sec3 deadline): does applyChangesOrUnchanged count as an applyChanges caller?
Ruling: it is not a caller of applyChanges. It is a second writer entry of the same class. Through onLockedBook it calls takeLock, loadConfig and writeChangeSet on an existing book. CAP-015 does not trip trigger (a) today:
- storeScopedVersion is the only non-test user, and nothing calls it;
- src/index.ts exports nothing;
- DEFAULT_COMMANDS is still only init, and src/cli is unchanged.

So the reachable surface does not widen. The API surface widens by one entry (applyChangesOrUnchanged) and one wrapper (storeScopedVersion). Severity stays low.

Measured, probe P2. With `.capdesk` symlinked to an outside copy, storeScopedVersion called without bookGate refuses with FILE_MISSING `.capdesk/state.yaml`. readHeads refuses the linked directory before writeChangeSet runs, and the outside snapshot is unchanged. On this path the residual is narrower than for raw applyChanges: there is no outside ledger append. takeLock/releaseLock and loadConfig still go through the link, which is the residual and N1 as recorded.

Required amendment to the risk record wording, for the Orchestrator and BA/PM (gf-plan23 tracking):
- in trigger (a), read "applyChanges" as "applyChanges, applyChangesOrUnchanged, or any core wrapper of either (for example storeScopedVersion)";
- the notABook fix goes in onLockedBook, so both entries get it in one place.

CAP-017, CAP-020 and CAP-010 are the first callers. If each one is reached only through a CommandSpec with opensBook: true, the trigger stays untripped. Otherwise the fix rides in that ticket, as recorded.

## G1: storeScopedVersion stores a version that fails schema 1. MEDIUM. Fix in the core; I recommend it rides in the CAP-015 rebase.
- Confirmed, probe P3. A change with quantity "abc" is stored: ok, 2 ledger entries (init plus the store), 1 commit. The next store gives FILE_MODIFIED naming `positions/0001-<id16>.yaml`.
- Every later reader of that head refuses until git restore, and the book shows a false tamper signal. That contradicts ADR-0006 gf-arch25 and gf-arch22 ("only an unadopted hand edit gives either").
- The impact is integrity and availability. It fails closed: no wrong figure is ever used. It cannot be reached today, because there is no caller.
- Ruling: a caller contract in CAP-017 and CAP-020 is not enough on its own. The core is the only writer of the book (AGENTS.md invariant), so the one store must refuse to write what its own read refuses. Otherwise every later writer (CAP-017, CAP-020, CAP-022 and the trades path) has to repeat the check.
- Fix: in store.ts, after buildScoped and before serializeVersion, run versionSchema.safeParse on the built version (export a `checkVersion` from version.ts). On failure throw TypeError as a programming error, the same pattern buildScoped uses for a row of another account. The throw happens inside the build, so the lock is released and nothing is written.
- Test: each of the QE G1 inputs gives a throw, an unchanged NFR-10 snapshot (files, ledger, HEAD) and no lock left behind.
- Timing: recommended in the rebase CAP-015 already owes (a few lines plus one test). If the owner defers it, the deadline is before the first non-test caller of storeScopedVersion merges (CAP-017 or CAP-020, whichever comes first), and that ticket carries the fix.
- At that trigger, import data reaches the store. If G1 is still open then, I re-rate it HIGH: one bad row would block every head reader in the book under a false FILE_MODIFIED, and Security/NFR would block that ticket.
- Proposed risk owner for the deferral: Olger Oeselg (owner). Medium, so the Orchestrator may apply the delegation.

## G2: shared mutable NO_CHANGE object. LOW.
- Confirmed, probe P4. a.warnings[0] === b.warnings[0], and a mutation shows up in the next result ("MUTATED").
- Only code in the same process can do this. A CLI run is one-shot, so it matters only for a long-lived process (a server, a monitor) or for CAP-010's reuse.
- Fix (trivial): Object.freeze the constant, or return `{...NO_CHANGE}` per result. Recommended in the same rebase.
- If deferred, the deadline is before CAP-010 reuses NO_CHANGE or before the first long-lived or unattended process, whichever comes first.
- Proposed owner: the owner (delegation).

## New: N2, a write fault moves the head before the version exists. LOW. Accept with a deadline.
- Measured, probe P1b. positions/ is made read-only (mode 555), then a store runs.
  - writeChangeSet writes in code-unit order, so `.capdesk/state.yaml` is renamed into place first.
  - The version's temp open then fails with EACCES, which is thrown.
  - Result: state.yaml now names a version that was never written. There is no ledger entry and no commit, and the lock is released.
  - The next store gives FILE_MISSING `positions`.
- The same happens on ENOSPC, EIO or a crash between the two renames.
- It fails closed and git can restore it. But it contradicts the same ADR-0006 premise as G1, and it is the first change set where a mutable pointer sorts before the content it names.
- Fix direction (writer, Tech Lead):
  - writeChangeSet writes paths that match IMMUTABLE first, then the mutable paths, and keeps the ledger `files` list in code-unit order so the bytes stay deterministic;
  - then a fault leaves at most an orphan version, which is harmless and which doctor (CAP-008) reports as FILE_UNTRACKED.
- Deadline: before the first of (1) the M0 release, (2) the first unattended, scheduled or monitor-profile run.
- Proposed owner: the owner (delegation).

## New: N3, a planted oversized `<NNNN>` name makes every store fail. LOW. Accept with a deadline.
- Measured, probe P1. A file named 233 nines + `-0123456789abcdef.yaml` in positions/ makes nextNumber produce a 256-byte name.
- The writer's check step throws ENAMETOOLONG before any write: state is unchanged, there is no ledger entry and no lock is left.
- Every store then gives INTERNAL_ERROR until the file is removed. git can carry such a file.
- The raw Node message holds the absolute path. The planted part is digits and hex only, so it cannot forge a line; it is the CAP-007 QE G1 and S1 class.
- The impact is availability only.
- Fix direction: nextNumber treats a candidate wider than a fixed bound (for example 18 digits) as not intact (FILE_MODIFIED naming it), or the store refuses with a fixed error.
- Deadline: the N1 trigger (before the first unattended, scheduled or monitor-profile run).
- Proposed owner: the owner (delegation).

## New: N4, the head read is unbounded. LOW. Extends CAP-007 S2.
- Measured, probe P5. A state.yaml with 20000 extra keys gives 20000 FILE_MODIFIED problems. Each `field` is cut at 64 code points, which is good and better than S2.
- readBookFile has no size cap; the plan dropped it.
- YAML alias expansion is bounded: a 10^6 alias bomb fails as "not valid YAML" in 2 ms.
- The impact is output volume and memory only, with escaping intact.
- Fix: the S2 direction applies here too. Cap the number of extra-key problems (the first N plus a count), and bound readBookFile for state.yaml and versions.
- Deadline: the S2 deadline, extended to the first CLI caller of readHeads or readVersion (CAP-017, CAP-020, CAP-010 or CAP-062).
- Proposed owner: the owner (delegation).

## G3 (BOM accepted by decodeUtf8) and G4 (top-level as_of moves back): INFORMATIONAL. I agree with QE.
- Neither is a security defect.
- G3: a non-canonical intact file is not a figure risk, and CAP-009 and CAP-008 report it.
- No owner action beyond noting them.

## ASVS L1 and NFRs
Item ids are from agent-factory/checklists/security-nfr-checklist.md, filtered to L1.
- V2.2.1 (business validation): pass on read, where schema 1 is strict. On write it is G1.
- V2.2.2 (validation at the trusted layer): G1 is exactly this. Its fix puts the check in the core store, not in a caller.
- V5.2.1 (accept only files of a size it can process): N4 and CAP-007 S2. Low, with a deadline.
- V5.3.2 (file paths from internally generated data): pass. Paths are digits, hex and constants.
- V2.3.1 (steps in order): pass. The head is read, built and written under one lock. N2 covers the fault case.
- V1.5.x (XML) and the HTTP, session and token items: not applicable. YAML takes no tags or merges, and alias expansion is bounded (P5).
- NFR-14: passes. No link is followed, nothing is written outside the book, YAML with no tags; the residual deadline is unchanged.
- NFR-10: refusals leave the book byte-identical, except N2 on a write fault.
- NFR-03: one ledger entry per stored version and none on NO_CHANGE.
- NFR-01: shuffled rows give identical bytes (property test).

## Compliance
compliance_regime is empty. CAP-015 is the first writer of holdings data (position versions), which is financial data, so the role's stop rule names a Compliance Officer hand-off. There is no new exposure: the data stays in the owner's local private book, with no network and no telemetry, and the fixtures are synthetic (accounts A and B, ETF-WORLD).
ACTION for the Orchestrator: run a short Compliance Officer check, or record the owner's waiver, before CAP-015 leaves In Security/NFR.

## Can CAP-015 go to Ready for UAT?
Yes, once all of these hold:
1. CAP-007 is on main, the branch is rebased on it, and the full gate is re-run green.
2. The Orchestrator records the owner's acceptance of G1 (the medium deferral, only if the fix does not ride in the rebase), G2, N2, N3 and N4 (low), and the residual wording amendment.
3. The Compliance Officer check or the owner's waiver is recorded.

If the rebase carries the G1 or G2 fix, or changes src/core/book/writer.ts in any other way, Security/NFR needs a short delta check of that diff only. Otherwise there is no re-review.

Evidence (scratch, not committed):
- /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec15/probe.test.ts
- /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec15/probe-out.txt
- /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/sec15/vitest.json
