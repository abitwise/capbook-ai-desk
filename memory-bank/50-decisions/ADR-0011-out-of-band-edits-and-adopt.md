# ADR-0011: Pending out-of-band edits block writes; `ledger adopt` rules

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0004 (guarded writer, crash recovery, `ledger adopt`). Answers System Analyst question SA-Q10, and decides the proposed `ledger adopt` refusal rules (context `gf-analysis`).

Amended 2026-11-27 (subtask gf-arch4).
- The "its schema" check for `.capdesk/config.yaml` in the adopt table is config schema 1 (ADR-0020). Adopting an invalid `dispatch` value is refused with `DISPATCH_SETTING_INVALID`.
- A dry run given `--run` records a proposal under `runs/` (ADR-0021). It is a write, so step 2a applies to it.
- `runs/**`, proposals included, stays not adoptable.

Amended 2026-11-27 (subtask gf-arch6).
- ADR-0024: `context` with `--run` moves from the read list to the writes, and step 2a applies to it. While a blocking finding is pending, every write in an open run is refused, `run finish` and `run abandon` included. The owner reverts or adopts, and the same run continues.
- ADR-0024: `ledger adopt` works with a run open. It takes no `--run`, is exempt from `RUN_FLAG_REQUIRED` and `VERDICT_REQUIRED`, and its ledger entry has `run: null`.
- ADR-0026: a path with no pending finding is refused with `NOTHING_TO_ADOPT`.

Amended 2026-11-27 (subtask gf-arch10).
- ADR-0020 / ADR-0026: read commands warn on blocking findings but refuse on an invalid `.capdesk/config.yaml` (`CONFIG_INVALID` or the field code), keeping the findings in `warnings[]`. The config check runs after the scan.
- `ledger adopt` of any path is refused while the config on disk is invalid; its `CHAIN_BROKEN` refusal comes first. The owner reverts or corrects the config edit first (ADR-0020 rule 3).

Amended 2026-11-28 (Architect/Design, subtask gf-arch24). Answers the CAP-008 System Analyst point SA-C08-7 edge (context `cap-008`, note 20261128T225619Z-system-analyst-observation-6d029a38). The edits are marked "(gf-arch24)". No new code.
- A `FILE_UNTRACKED` finding at exactly `.capdesk/lock.break`, the break guard, does not block. doctor still reports it (CAP-008 criterion 7).
- Step 2a and the read commands run the doctor scan of ADR-0004 (gf-arch24), limited to the blocking findings.

## Context

§9: the core is the only writer except for `strategy.md`, and `doctor` reports anything changed outside the core. The owner adopts or reverts it. §10.4: the ledger makes an out-of-band edit visible at the next interactive run. ADR-0004 left two things open.
- Whether a write may proceed while an out-of-band change is pending. SA-Q10 asks this for run start and for a write to the affected path.
- What `ledger adopt` may accept. The System Analyst proposed refusing immutable inputs and schema-invalid files.

Two risks shape the answer.
- **Reads.** The core reads mutable files: `instruments.yaml`, `prices/*.yaml`, `unknowns.yaml`, `.capdesk/state.yaml`, `.capdesk/config.yaml` and mappings. A hand edit to any of them would silently flow into computed output and stored artifacts.
- **Writes.** A write to an edited path would overwrite unrecorded content, which could be owner text (invariant 5).

## Decision

**Blocking findings.** These `doctor` findings block writes:
- `CHAIN_BROKEN`
- `FILE_MODIFIED`
- `FILE_MISSING`
- `OWNER_EDIT`
- `FILE_UNTRACKED`, when the path lies under a core-managed location: any path in the ADR-0006 layout (the named root files, `policy/`, `positions/`, `imports/`, `prices/`, `reports/`, `runs/`, `.capdesk/`), minus the ignored paths of ADR-0004.

These findings do not block:
- `UNCOMMITTED`. The next write retries the commit (ADR-0004).
- `INSTALL_DRIFT`. Install files are not book state.
- `FILE_UNTRACKED` elsewhere, for example an export the owner dropped in the book root. The core never reads those paths.
- (gf-arch24) `FILE_UNTRACKED` at exactly `.capdesk/lock.break`, whatever its type. This is an exception to the `.capdesk/` class above. Entries below it, if it is a directory, still block.
  - The guard exists while a breaker holds it, even while another writer holds a live lock. That writer's step 2a would otherwise refuse it for no fault.
  - The core never reads the guard as data. A leftover guard matters only when a stale lock must be broken. That break gives `BOOK_LOCKED` with the fixed hint naming the guard (ADR-0004, gf-arch21 item 4), so the owner learns of it there and from doctor.
  - Adopting it stays `NOT_ADOPTABLE` ("everything else" below).

`doctor` itself is unchanged: it reports every finding and exits 2 on any. (gf-arch24) Its exit is 1 when git cannot read the repository (ADR-0004, gf-arch24 item 5).

**Guarded writer, new step 2a (after the lock, before validation).** Run the doctor scan. If it finds a blocking finding, refuse with exit 2 `OUT_OF_BAND_PENDING`. Each finding goes in `errors[]` with its doctor code and `file`, and the hint names `capdesk ledger adopt <path>` or reverting with git. The book is unchanged.

This covers every mutating command, including `run start`. An interactive run therefore cannot start while an edit is pending, which answers SA-Q10 as "refuse until adopt or revert", for the whole book and not only the edited path.

(gf-arch24) **What the step 2a scan is (CAP-009).**
- It is doctor's scan (ADR-0004, gf-arch24): the same book read (item 2) and the same chain rules (item 3), the HEAD prefix rule included. So no entry can hang a write or redirect its reads.
- It computes only the blocking findings. `UNCOMMITTED` and `INSTALL_DRIFT` are not computed.
- The HEAD prefix rule costs one git read for each write. When git cannot read the repository, step 2a skips that rule and does not refuse on that ground. The write then goes on as CAP-007 builds it: `GIT_FAILED` at step 5 under `git.autocommit: true`. doctor is the command that reports `GIT_FAILED` for the scan.
- `errors[]` is in doctor's order, without the git and config entries. It has no cap, as for doctor (ADR-0004, gf-arch24 item 6).
- `ledger adopt`'s `CHAIN_BROKEN` refusal uses the same chain check.
- A read command's `OUT_OF_BAND_PENDING` warnings come from the same scan, in the same order.

Exempt from step 2a:
- `init`, because no book exists yet.
- `adapter generate`, which writes only install files (ADR-0005).
- `ledger adopt`, which is the remedy. It still refuses on `CHAIN_BROKEN`.

**Read commands** (`compute`, `render`, `context`, `show`, `verify`, `policy show|validate`, `positions diff`, `run status`) run the same scan. They add the blocking findings to `warnings[]` as `OUT_OF_BAND_PENDING` and still answer. Nothing they produce can enter the book until the findings clear, because the submit is a write.

**`ledger adopt <path>… --approval <text>|--approval-file <path>`.** The approval is the owner's acceptance (ADR-0012), so an agent cannot launder its own direct edit without an approval record naming the paths. Adopt is all-or-nothing across its paths (NFR-10). Each path must carry a pending finding. A path's class decides what is allowed:

| Path class | Adoptable | Checks |
|---|---|---|
| `strategy.md` | modified (`OWNER_EDIT`) | valid UTF-8 |
| `.capdesk/config.yaml` | modified | its schema |
| `prices/<YYYY-MM-DD>.yaml` | modified or new | schema; filename date valid; every instrument exists in the master; `source: manual`; **additions only**. A changed or removed existing entry is `PRICE_CONFLICT`, with the hint `prices set --correct` (ADR-0015) |
| `imports/mappings/<source>.yaml` | modified or new | schema (ADR-0014); every target instrument exists |
| everything else | **refused**, `NOT_ADOPTABLE` | the error names the class and the remedy |

"Everything else" covers:
- The content-addressed files: `policy/*`, `positions/*`, and raw files in `imports/` (invariant 2).
- `policy.yaml`, because it must equal its head version. Policy changes go through `policy set`.
- `instruments.yaml`, which goes through `instruments set` (ADR-0009).
- `unknowns.yaml`, which the core maintains.
- `.capdesk/state.yaml`, because heads move only with their command.
- `.capdesk/ledger.jsonl`.
- `reports/**` and `runs/**`, because adopting them would let unverified prose bypass `artifact submit`.

Adopting a deletion (`FILE_MISSING`) is refused for every path. The remedy for a refused path is to revert it with git (or delete an untracked file) and run the proper command.

**Crash recovery (amends ADR-0004).** A crash between the file renames and the ledger append leaves files that `doctor` reports. The recovery is revert and re-run, not adopt. Every M0 command is safe to repeat, and most of what a crash leaves behind is not adoptable anyway.

To recover from `CHAIN_BROKEN`, restore `.capdesk/ledger.jsonl` from git, run `doctor` again, then revert or adopt what remains. These steps belong in the user docs.

## Alternatives

- **Warn and continue.** Rejected: hand-edited prices or instruments would flow into stored artifacts with the core's verification on them, which defeats the purpose of the ledger.
- **Block only writes to the edited path.** Rejected: it does not cover reads of edited inputs, so a second rule would be needed. One book-wide rule is simpler to state and test.
- **Block on every finding, including stray untracked files and `UNCOMMITTED`.** Rejected: an export dropped in the book root would block the import of that very export, and a git hiccup would block its own retry.
- **Let adopt accept any schema-valid file.** Rejected: adopting `policy.yaml`, `instruments.yaml` or reports would bypass the approval, sync and verify rules that their dedicated commands enforce.
- (gf-arch24) **A leftover guard blocks writes**, as the `.capdesk/` class gave before. Rejected. A live break makes another writer's step 2a refuse for no fault, and the guard does no harm until a stale lock must be broken. The break then names it.
- (gf-arch24) **Step 2a skips the guard only while the scanner holds the lock** (the System Analyst's form). Rejected. The writer that sees a breaker's guard is exactly the one holding the lock, so this is the same rule with a condition that is always true.
- (gf-arch24) **Ignore the guard entirely**, like `.capdesk/lock`. Rejected. ADR-0004 (gf-arch21 item 4) put it outside the ignored paths so that the owner can find a leftover one.

## Consequences

- An owner's hand edit of `strategy.md` must be adopted before the next run starts. The Desk Lead sees `OUT_OF_BAND_PENDING` at `run start` and asks the owner to adopt it.
- Because blocking findings refuse the submit, a stored status pack can never show a blocking finding in its inbox. A doctor count there (SA-Q15) could only show non-blocking ones.
- Each write runs a doctor scan, which hashes every ledgered file. For an M0 book this is small. The cost for a book after years of daily price files has not been measured (`UNKNOWN - verify` when the M2 monitor writes daily). The design states no CLI latency target, so none is set here.
- Tests needed:
  - a blocked write for each blocking code, and `run start` blocked;
  - each non-blocking code allowed;
  - each read command warning;
  - each adopt class accepted or refused, with `PRICE_CONFLICT` and `NOT_ADOPTABLE`;
  - adopt refused on a broken chain;
  - adopt without an approval refused.
- (gf-arch24) CAP-009 tests. BA/PM adds the criteria; this ADR edits no ticket or feature file.
  - A leftover `.capdesk/lock.break` and no lock: a write succeeds, with no `OUT_OF_BAND_PENDING`. This changes the FEAT-001 row that the System Analyst wrote from the ADRs as they read before.
  - A FIFO at a ledgered path: the write is refused `FILE_MODIFIED` and does not hang.
  - An emptied ledger: refused `CHAIN_BROKEN` at line 1, so no second genesis is written (CAP-007 QE gap 9).
  - A tail cut from committed entries: refused.
  - `.git` removed under `git.autocommit: true`: the write is not refused at step 2a, and it ends `GIT_FAILED` at step 5.
- (gf-arch24) Neither the `errors[]` of step 2a nor the warnings of the reads is capped. Blocking findings come only from hand edits, and each one blocks every write. Whether a real book ever lists hundreds is `UNKNOWN - verify`. A cap would change NFR-04's wording, so it would go to the owner (ADR-0004, gf-arch24 item 6).

## Rollback

Before M7: loosen or tighten the blocking set or the adopt table, and supersede this ADR. The rules are code in `src/core/book`, with no stored format attached.
