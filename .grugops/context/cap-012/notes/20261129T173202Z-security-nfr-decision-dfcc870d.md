---
id: 20261129T173202Z-security-nfr-decision-dfcc870d
kind: decision
by: security-nfr
at: 2026-11-29T17:32:02.330Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-072
  - ADR-0012
supersedes: 
seal: sha256:1bcbf8a2f7f6d56c238b99218a985d896817a91790443f65b43e710cd73a35e9
---

Security/NFR, subtask cap-012-sec2. Delta re-check of my review 20261129T150532Z-security-nfr-decision-431fd29b (PASS_WITH_RISKS at 68531b6, merge conditions M1-M3) after the rebase round. Head under review: 105f7f0 on grugops/ticket-to-pr-CAP-012 (dd7c61f rebased onto local main 58227f0, plus the QE test-only commit). Read: engineer note 20261129T171431Z-software-engineer-decision-00ebbb08, Orchestrator re-check 20261129T171604Z-orchestrator-observation-81773761 (2185/2185), delta QE 20261129T172650Z-qe-e2e-observation-1baf8dcc (PASS, 2205/2205). Code read with git diff main...105f7f0 and git show, read-only. Probes ran in a detached scratch worktree, now removed. Nothing committed; board, tickets and queue not edited. Config: lean, asvs_level L1, block_on high, compliance_regime [].

RESULT: PASS_WITH_RISKS. No required fix on 105f7f0. M1, M2 and M3 are met. Nothing at or above high. CAP-012 can move to Ready for UAT and, after the owner's accept, merge. One new pair condition (M4, below) binds CAP-072, not CAP-012, if CAP-012 merges first.

## Tests run (one file per vitest run, --coverage.enabled=false, Node 26, Linux, head 105f7f0)
writer-approval-unchanged 5/5, writer-approval-unchanged-qe 13/13, writer-approval 10/10, config-approval-bounds-qe 7/7, cli approval 34/34, approval-qe 45/45, serialise-escape 1/1, stderr-lines 11/11, stderr-lines-qe 54/54, codes 10/10, config 17/17, positions/store 11/11. The full suite was not rerun; QE's 2205/2205 on 105f7f0 stands.

## M1 (CAP-015 order, the HIGH one): MET
- src/core/book/writer.ts onLockedBook: profile check, lock, loadConfig, then group 4 (readInstruction(ctx.approval.input) when ctx.approval is present), then step(config, warnings, instruction). applyChanges and applyChangesOrUnchanged both go through it, and writeBuilt builds the record from the checked instruction. storeScopedVersion (src/core/positions/store.ts:52) passes the caller's ctx unchanged to applyChangesOrUnchanged.
- The required T5 rows exist and bite: gated + unchanged + no approval gives exactly APPROVAL_REQUIRED, not NO_CHANGE, with the build never called; gated + approval + unchanged gives NO_CHANGE and no entry. QE mutations A, B, C and E each turn rows red; the QE missing-head row proves the check runs before storeScopedVersion's build reads the head.
- Writers outside onLockedBook: only init.ts:189 (writeChangeSet, ungated, no approval; step 1 refuses init with an approval). Writer-call grep at 105f7f0: init.ts:176, init.ts:189, store.ts:52. No src CommandSpec sets `gated`, and src/index.ts is still `export {};`.

## M2 (CAP-065 order): MET
src/cli/main.ts: `stderr += \`  error: result could not be serialised: ${escapeValue(thrown)}\n\``, the labelled form. CAP-065's stderr-lines tests are byte-unchanged and pass. Probe Q1b also showed CAP-065's labelled `  stack:` line on a thrown error, so my earlier I-1(b) (S1 forged line through the stack path) is closed on this base.

## M3 (CAP-066 order): MET
The approval_mode branch (config.ts:118-127) sits inside checkConfig's issue loop, before the sort and the CHECK_ERRORS_MAX cap; cutKey untouched; CAP-066's config-bounds files unchanged and passing; config.test.ts differs from 58227f0 only in the declared line-114 case. QE's config-approval-bounds-qe file now pins it (QE gap 1 closed).

## What the rebase brought
- CAP-015's writers now run group 4. This is the intended M1 effect. It widens R-a's surface: a gated storeScopedVersion caller (CAP-017, CAP-020) must set ctx.approval, the same two-switch contract. Covered by R-a's existing deadline; no new rating.
- Codes: APPROVAL_MODE_UNSUPPORTED, APPROVAL_NOT_APPLICABLE, APPROVAL_REQUIRED, all usage (exit 2), appended after CAP-015's block; 49 codes; codes.test.ts keeps CAP-015's case intact. No security effect.
- docs/commands.md: the approval step order and whitespace set match the code; "Nothing is written before every check passes" still holds. No security effect.
- dd7c61f (gf-arch37 artifact paths in the replay helper): narrows the helper to ADR-0006 paths. It closes the "artifact path rule UNKNOWN - verify" part of G1. Test-only.
- No new fs or network import in src (NFR-08).

## QE gap 3 (writeChangeSet exported, skips group 4): INFO, no acceptance needed
It is exported for init, which takes its own lock on a book it just created. Its only caller is ungated. A future writer calling it directly would skip the profile check, the config check and group 4. The CAP-064 (a) writer-call grep already lists writeChangeSet and is the watch. Optional (Tech Lead's call, not a CAP-012 change): a doc line on writeChangeSet saying init is its only caller and every other writer goes through applyChanges or applyChangesOrUnchanged.

## QE gap 4 (--approval text not checked for well-formed UTF-16): LOW. Fix belongs in CAP-072, option (b), as a general writer rule
Probes (scratch test through run() and the core writers; CAP-072's src diff 58227f0..98d30fd applied uncommitted on top of 105f7f0):
- Q1. 105f7f0 alone: `--approval "ok \uD800 end"` exits 0; the ledger holds `\ud800`; readLedger reads it; a second gated apply exits 0. With CAP-072: the first apply still exits 0, then readLedger throws `ledger: line 2 is not an entry` and every later write is INTERNAL_ERROR (exit 1), book byte-identical, lock released. The book is bricked for writes until a hand edit or a git revert of that commit.
- Q2. CAP-015's serializeVersion shape (a lone surrogate in an account id via storeScopedVersion): 105f7f0 alone stores it. With CAP-072: storeScopedVersion's own pre-write round-trip (`if (!parseVersion(bytes, file).ok) throw`) throws TypeError before anything is written; book byte-identical, lock released, ledger readable. So CAP-015's writer already obeys "write nothing the read refuses". It needs no fix.
- Q3. A change-set path holding a lone surrogate (ungated applyChanges): pathProblems does not refuse it. The file lands on disk as U+FFFD while the ledger records `\ud800` (a ledger/disk name mismatch even today). With CAP-072 the next ledger read throws: same brick. No src caller builds a path from user text today, so this is latent.

Rating: LOW (not HIGH, not INFO).
- Reachability: none on the supported platforms. A real Linux or macOS argv is bytes; Node maps invalid UTF-8 to U+FFFD (QE checked). --approval-file uses the fatal decoder. There is no library API (src/index.ts is empty), so only an in-process run() caller, which today means tests. Windows UTF-16 argv is not a supported platform: UNKNOWN - verify.
- Impact: availability of the owner's own book for writes, recoverable from git. No confidentiality or integrity loss, nothing half-written.
- It is not live on main today. It goes live only when both CAP-012 and CAP-072 are on main.

Where the fix belongs:
- Not (a). CAP-012 has no defect on its own base: today's parseLedger accepts the string. Reopening CAP-012 costs a full delta round (commit, QE, gate) for a LOW that cannot be reached.
- Not (c). CAP-072 creates the brick by changing the read rule. Its fix is a few lines, and its Tech Lead plan already scheduled this Security check.
- (b), stated as one general rule. The core writes no string its own read would refuse, and it checks before step 4 writes the first byte. That is the better home than a per-input check. Two in-code writers reach a stored file the reader parses. The version writer already has the guard (Q2). The ledger writer does not (Q1, Q3). The rule belongs in CAP-072, the ticket that changes the read.
- Placement constraint (load-bearing). The check must run in writeChangeSet before the step 4 write loop, or earlier. It must NOT go in makeEntry or appendEntry. writeChangeSet calls makeEntry after the files are written, so a refusal there leaves files with no ledger entry, a partial write that is worse than the brick. Two ways are acceptable, the Tech Lead's call:
  - (i) Build the candidate entry before step 4 (each file's sha256 comes from its bytes) and require parseLedger(entryLine(entry)) to accept it, else throw. This is the same round-trip pattern as storeScopedVersion, and it covers any future entry field.
  - (ii) Per-input refusals before the write: pathProblems refuses a path that is not well-formed (PATH_REFUSED), and readInstruction refuses non-well-formed `--approval` text.
- User-facing refusal. On top of the general rule, readInstruction should refuse non-well-formed `--approval` text as APPROVAL_REQUIRED, field approval, with a fixed message, never the text, so the owner gets a usage error and not INTERNAL_ERROR. docs/commands.md approval-check item 3 is updated with it. This part touches approval.ts, so it goes in whichever of CAP-012 and CAP-072 merges second.

M4 (new pair condition; the Orchestrator enforces):
- CAP-072 does not merge to main without the general writer rule above, placed before step 4, with a test showing that a lone surrogate in a change-set path, and (once CAP-012 is on main) in `--approval` text, leaves the book byte-identical and the ledger readable.
- Whichever of CAP-012 and CAP-072 merges second adds the readInstruction refusal and its run() test.
- Expected order: CAP-012 first, so both parts land in CAP-072. If CAP-072 merges first, CAP-012's rebase adds the readInstruction refusal before CAP-012 merges.
- Severity if missed: LOW, unchanged (not reachable on supported platforms). The M4 owner is CAP-072's Tech Lead.

## Rated risks: status
- R-a, MEDIUM: STILL STANDS, still accepted (owner's delegation, Orchestrator 4cc245de). The two-switch contract (CommandSpec.gated plus WriteContext.approval) is unchanged. No real gated command is in src. The rebase adds storeScopedVersion callers to the surface. Deadline unchanged: before CAP-010 merges, then each gated command (CAP-009, CAP-011, CAP-017, CAP-020, CAP-033). Each needs the two run() tests, or Security reopens it at HIGH. Risk owner: the owner.
- G1, LOW: STILL STANDS, still accepted. dd7c61f closed the artifact-path part only. The kind check and duplicate check are due before CAP-010 merges, and the adopt id form before CAP-011. Risk owner: the owner.
- Gap 4, LOW: recommended for acceptance on CAP-012 under the owner's delegation, with the fix tracked in CAP-072 by M4. Risk owner: the owner; fix owner: CAP-072's Tech Lead.
- I-1: (a) still INFO (no chain verifier until CAP-008); (b) closed by CAP-065 on this base; (c) unchanged, no Compliance hand-off.
- QE gap 3: INFO, no acceptance needed.

## ASVS L1 and NFRs on this delta
The V2.2.1/V2.2.2, V2.3.1/V8.3.1, V5.2.1, V5.3.2 and V1.2.3 results from my 431fd29b review hold on 105f7f0. The step order is now enforced on every writer path (M1). NFR-03, NFR-08, NFR-10 and NFR-14: PASS. The gap 4 note covers NFR-10's "a refusal leaves the book usable" in the CAP-012 plus CAP-072 combination, which CAP-072 closes.

Move: CAP-012 In Security/NFR -> Ready for UAT (PASS_WITH_RISKS). It may merge after the owner's accept under M1-M3, which are all met on 105f7f0. M4 binds CAP-072. The board is left to the Orchestrator.
