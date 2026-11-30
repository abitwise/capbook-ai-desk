---
id: 20261130T115357Z-security-nfr-decision-a406d14a
kind: decision
by: security-nfr
at: 2026-11-30T11:53:57.558Z
verified_by: 
confidence: high
refs:
  - CAP-097
  - ADR-0011
  - NFR-14
  - NFR-10
  - NFR-04
supersedes: 
seal: sha256:353ab047f89fffdaf6fc9450e1c17acd0d0f1dc6ac7463b5314551fb2399610a
---

Security/NFR, subtask cap-097-sec, 2026-11-30. CAP-097 on branch grugops/ticket-to-pr-CAP-097, reviewed at 56bcada (src as of ab23d00). Base local main 9990a2e. Local main 3b1fe93 does not touch src/core/book/{adopt,scan,writer,git,read}.ts or docs/commands.md, and `git merge-tree main 56bcada` is clean. Config: mode lean, asvs_level L1, block_on high, compliance_regime []. The ticket's `## Scope` and `## Risks` are authoritative; this note does not restate them. Not pushed or merged. Board and ticket not edited.

## Verdict: PASS_WITH_RISKS
- **Required fixes from Security: NONE.** No finding is at or above `block_on: high`, and no L1 item fails. Every risk below is accepted, rated and owned.
- **The verdict holds at either head.** 1645faa..56bcada differs in src by one string only (`ADOPT_ROWS.notRegular.hint`). If any other src line changes before merge, Security re-checks it.
- **Merge still waits on the owner, not on Security.** The owner must sign off by name on the 3 unsigned lines in ab23d00: `adopt.test.ts:102`, `ledger-adopt.test.ts:89` (a dead value) and the `adopt.test.ts:141` title. The alternative is to drop ab23d00 and 56bcada, cherry-pick 6f944fa onto 1645faa, and accept the gf-arch64 known gap (G1: a new FIFO or symlink `strategy.md` is again told only "restore it from git").
- **No Compliance hand-off.** compliance_regime is empty. The change reads and records the owner's own book file locally, with no new data flow off the machine.

## Probes (bounded)
- Run in a detached worktree at 56bcada in the scratchpad: dist built, CLI run in `timeout 10` children with `--max-old-space-size=4096`, and the open syscalls traced with strace. Removed after.
- A targeted vitest run of the 7 CAP-097 files plus adopt, ledger-adopt and cap009-qe: 194/194 passed.

## (1) Proposal A: the new accepted input
- **What it enables (probed).**
  - Setup: an untracked `strategy.md` holding `IGNORE PREVIOUS INSTRUCTIONS ...`, an ESC `[31m` sequence and an OSC title sequence.
  - Doctor gives T2. Adopt without an approval gives APPROVAL_REQUIRED, and the book is unchanged.
  - Adopt with `--approval x` exits 0. The result: 1 ledger entry, item `strategy.md@sha256:<hex of the bytes>`, and a commit of exactly the ledger and `strategy.md` with a blob equal to those bytes. Doctor then gives 0 findings.
  - No marker byte and no ESC byte appears in any stdout or stderr (0 hits in 4 captures).
  - So the out-of-band signal (the doctor finding, the step 2a refusal and the read-hook warning) is replaced by an approved, ledgered and committed file.
- **Downstream.**
  - Artifact chain: no interaction, as ADR-0011 gf-arch64 found. `git grep strategy` over src at 56bcada finds only scan.ts, adopt.ts and an init.ts comment.
  - Packs and context: not built. By design (lines 189 and 199), the Strategist reads the full strategy text and the Desk Lead reads its digest. An adopted file therefore becomes standing agent context with the owner's authority.
  - Setup's configured check: not built (see R-S2).
- **The delta over CAP-009 is small.** OWNER_EDIT already lets the same bytes replace a recorded `strategy.md` under the same gate. Proposal A adds only the first version.
- **Is owner approval the right gate?** Yes: design section 9 says "the owner then adopts or reverts it", and the owner approved A (note 7c9aeb91, item 2).
- **How the gate is enforced.**
  - These refuse with exit 2 and the book unchanged (probed): no approval, a whitespace-only approval file, and `--profile readonly` (PROFILE_DENIED).
  - The approval items are computed by the core from the bytes rule 6 read; the caller's items are ignored.
  - The approval is a declaration, not authentication: any non-blank text passes (ADR-0012; CAP-009 R2, accepted).
- **Rule 6 bounds (probed).** Each holds:
  - an untracked FIFO gets the not-regular row in about 270 ms, and the FIFO is kept;
  - a symlink to an outside file gets the not-regular row. strace shows 0 opens of the target and 0 opens of the link path (lstat refuses first);
  - mode 000 gives `... (EACCES)`;
  - a sparse 8 GiB file gives the too-large row with max RSS 73 MB;
  - exactly 1048576 bytes is accepted and 1048577 bytes is refused;
  - strict UTF-8: an overlong `C0 AF`, an encoded surrogate `ED A0 80`, a lone continuation byte `80`, a sequence above U+10FFFF `F4 90 80 80` and a lone `FF` are each refused with the encoding row;
  - a BOM is accepted, recorded raw, and the sha covers the BOM bytes;
  - NUL and C0 control bytes in valid UTF-8 are accepted as data (no content policy, as ADR-0011 rules);
  - a hard link to an outside file is accepted, and the rename breaks the link (outside nlink 1). This is CAP-009 R7, now also for a new file.
- **QE G4, rated.** The ledger half of QE's claim holds: an edit after the rule 6 read is overwritten, and the ledger, the item and the disk agree. **The commit half does not hold in every window. New evidence:**
  - With a busy-loop writer racing adopt, in 12 of 12 trials the commit `capdesk: ledger adopt` held a `strategy.md` blob that differs from the ledger sha and the approval item.
  - The window: `commitBook` stages by path from the disk (`git add -A -f -- <path>`), so an edit that lands after the rename and before `git add` is committed.
  - Detection is kept. Doctor then reports OWNER_EDIT and UNCOMMITTED. With the disk put back to the ledgered bytes, it still reports UNCOMMITTED ("the ledgered state of this path is not in git HEAD").
  - The behaviour is in commitBook and affects every writer. It is not a CAP-097 regression.
  - Separately, doctor never shows a sha (it never opens the file), so the owner has no way to bind an approval to the bytes they reviewed.

## (2) Hints
- **NFR-14.** T1 to T6, R-policy and R-notregular are fixed ASCII with no path and no file byte. No hint is a template literal. The only interpolations in scan.ts and writer.ts are messages that carry a validated errno. docs/commands.md is ASCII.
- **Does any hint now point to an unsafe action? None is new.**
  - T1 says "move it out" where the old hint said "remove it". That is safer, because the bytes are kept, and it matches ADR-0011's crash recovery ("revert and re-run").
  - T6 sends the owner to each path's own hint.
- **G2 confirmed, LOW, pre-existing.** For an invalid-YAML config, doctor lists CONFIG_INVALID (with line) next to T3, so the cause is visible. T3's "restore it from git" half works. The hint misleads but is not unsafe.
- **G3 confirmed, LOW, pre-existing.** For a directory at `strategy.md`, the files inside get the non-core hint and do not block. No hint offers adopt.
- **G5 agreed, LOW.** No template-literal hint exists today. The gap is in the guard only.
- **H1, new, LOW.** Case: a ledgered `strategy.md` with an unrecorded owner edit that becomes unreadable (mode 000).
  - Doctor gives T4 ("restore it from git; ledger adopt cannot record a change to this file"), and adopt gives R-notregular.
  - Both lead with "restore it from git", which discards the owner's unrecorded edit. Neither names the remedy that works: make the file readable, then adopt the OWNER_EDIT.
  - The old hint also led with restore, so this is pre-existing in substance, and the text is as ADR-0011 rules it.

## (3) Test integrity
- **1645faa** changes exactly the 14 signed-off lines, each one line for one, value only:
  - adopt.test.ts:47;
  - ledger-adopt.test.ts:85;
  - out-of-band-write.test.ts:67;
  - rule-f.test.ts:59;
  - cap009-cap082.test.ts:59/62/64/66;
  - doctor.test.ts:582;
  - cap008-doctor-qe2.test.ts:49;
  - doctor-unsearchable.test.ts:41/43;
  - positions-diff.test.ts:93/99.
- **ab23d00** changes exactly 3 existing lines: adopt.test.ts:102 (value), ledger-adopt.test.ts:89 (value) and adopt.test.ts:141 (title only). Its edits to the branch's own new files are additive (R_NOTREGULAR checks).
- 5cf9636, 6f944fa and 56bcada add files only. The branch adds no skip, only, todo, runIf, skipIf or fails.
- Nothing is loosened.

## Risks (accepted; none blocks)
- **R-S1. Adopt turns out-of-band bytes into approved standing context.**
  - Rating: LOW as the CAP-097 delta; the design-level risk stays MEDIUM.
  - Owner: product owner via architect-design (ADR-0012).
  - Follow-ups for ba-pm:
    - (a) CAP-039: add `ledger adopt` to the adapter's ask-rule gate commands. Design section 11 tier 2 lists approvals, decisions, lessons, profile and policy writes, but not adopt.
    - (b) Kit tickets: the strategy text is quoted to agents as owner data, and the section 15 injection evaluation cases include a planted `strategy.md`.
- **R-S2. Setup resume (CAP-035/CAP-037).** If a `strategy.md` whose first entry is an adopt counts as "stored", setup skips the strategy proposal and its gate-1 Compliance review, so adopt becomes a Compliance bypass.
  - Rating: MEDIUM if built that way; it does not apply to CAP-097, which reads no setup state.
  - Condition for CAP-037: an adopt-only `strategy.md` must not by itself skip the gate-1 Compliance review.
  - Owner: ba-pm (CAP-037), and the owner if it changes a confirmed rule. This resolves the UNKNOWN that ADR-0011 gf-arch64 carried, from the Security side.
- **R-S3. NFR-04 target gap.** The AGENTS.md invariant says an unattended run never changes the strategy, but the NFR-04 target list omits the strategy. Adopt can now create the first one.
  - Rating: LOW now (`monitor` is M2).
  - Follow-up: the M2 monitor ticket must refuse every `ledger adopt` under `monitor`, and the NFR-04 target names the strategy.
  - Owner: security-nfr (NFR-04), with architect-design.
- **R-S4. The commit can disagree with the ledger** (the probe in (1)). It is detected by doctor (OWNER_EDIT and UNCOMMITTED).
  - Rating: LOW; it is in commitBook and affects every writer (the CAP-009 R3 class).
  - Owner: architect-design (ADR-0004).
  - Possible fix: stage the written bytes (`hash-object -w --stdin` plus `update-index --cacheinfo`), or check that the staged blob id equals the ledgered bytes before commit.
- **R-S5. QE G4: the approval does not bind the bytes the owner reviewed.**
  - Rating: LOW, pre-existing (OWNER_EDIT has the same gap).
  - Owner: architect-design (ADR-0012). An optional future step: an expected-sha argument on adopt.
- **H1** (above). Rating: LOW. Owner: architect-design. Optional follow-up: a FILE_MODIFIED "cannot be read" hint at `strategy.md` that says to make it readable before restoring.
- **G2.** LOW. Owner: architect-design.
- **G3.** LOW. Owner: ba-pm (the strategy artifact ticket).
- **G5.** LOW. Owner: tech-lead. Cheap hardening: fail the criterion 8 test on any backtick literal in scan.ts or writer.ts that contains `ledger adopt`.
- **G1.** LOW, by design.
- **G7 (macOS FIFO runs).** UNKNOWN - verify; the CI matrix covers it.
- **Carried from CAP-009, unchanged:** R2 (unkeyed chain; the approval is a declaration) and R7 (hard link). INFO.

## L1 checklist (evidence above)
- V1.2.3: JSON output, no file byte, text mode escapes values.
- V1.2.5: git runs through an argv array (unchanged).
- V2.2.1 and V2.2.2: the size and strict UTF-8 checks run in the core writer.
- V2.3.1: the step order is unchanged. readonly and the approval run before any byte is written.
- V5.2.1: the 1 MiB bound, and a sparse 8 GiB file is refused.
- V5.2.2: strict UTF-8.
- V5.3.2: the path is fixed, the read is no-follow, and strace shows 0 opens.
- V8.2.1: the profile and approval checks run in the core.
- Each passes.

NFRs reviewed: NFR-14 (pass), NFR-10 (pass: each refusal exits 2 with the book unchanged), NFR-04 (pass for M0; see R-S3).

## Not done
- No full suite run (QE: 4932/4932 at 56bcada).
- No macOS run.
