---
id: 20261129T230434Z-security-nfr-decision-7165ad66
kind: decision
by: security-nfr
at: 2026-11-29T23:04:34.776Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - NFR-14
supersedes: 
seal: sha256:0248f59706412623fca0d89185a84d7fc0559803b960bbc3bb45e91949c97b5b
---

Security/NFR, subtask cap-008-sec2: scoped re-check of the CAP-008 integration round. Branch grugops/ticket-to-pr-CAP-008 at f4e745e (from 6547ace): 8d4c791 merge of local main 2269d62, caf0d54 R1-R5, 5a62b8f the fix, 05b6161 the guard shrink, f4e745e QE tests. Read: my 316927bd, Orchestrator 5db0f63f, engineer 64d7abb4, Orchestrator cd6e59a1, QE 9011505c, Architect gf-arch48 23d9a205, Orchestrator 2463fa21, ADR-0004 gf-arch48 lines on the planning branch. Code read with git show and git diff, read-only. Probe: git archive f4e745e into the scratchpad, built with tsc (lockfile identical to the planning checkout), git 2.53.0, Node 26.12.1, Linux, not root. Every child ran with a kill timer, the whole probe under timeout 300 and --max-old-space-size=4096. The full suite was not run again (QE 9011505c: 2966/2966; Orchestrator cd6e59a1: 2955/2955 at 05b6161). Scratch removed; nothing committed.

## Result: PASS_WITH_RISKS
No required fix. S-1 and S-2 are closed as ruled. The open items are residuals that the Orchestrator already accepted or that are LOW or INFO; none is new. CAP-008 can move In Security/NFR -> Ready for UAT. No Compliance hand-off: compliance_regime is not set, and doctor hashes book files without echoing them (unchanged from 316927bd).

## S-1 closed (lazy fetch)
- Code: src/cli/index.ts sets process.env.GIT_NO_LAZY_FETCH = "1" at module top level, with no condition, before run. src has exactly two execFileSync("git") sites (git.ts git() and gitRead), neither passes env, so every git child inherits the variable. No other child_process use exists in src. The only process.env use in src is index.ts (ADR-0002 holds). QE's PATH shim showed init (10 children) and doctor (17 children) start git with "1" only, even with GIT_NO_LAZY_FETCH=0 in the parent.
- My probe on the f4e745e build, GIT_NO_LAZY_FETCH removed from the parent env, with this config in .git/config: an ext:: promisor remote (remote.origin.url = ext::<marker script>, protocol.ext.allow=always, extensions.partialClone=origin, remote.origin.uploadpack), a second local-path promisor remote with its own uploadpack, protocol.file.allow=always, core.fsmonitor, core.hooksPath (pre-commit, post-commit, post-checkout, post-index-change, reference-transaction, fsmonitor-watchman, post-rewrite, pre-auto-gc, post-merge), core.pager, pager.cat-file, credential.helper, core.sshCommand, core.askPass, core.alternateRefsCommand, gpg.program, diff.external, filter.x.{clean,smudge,process} with `* filter=x diff=x` in info/attributes, trace2.{event,normal,perf}Target, gc.auto=1, maintenance.auto=true, and objects/info/alternates naming another repository.
  - P1, healthy book: doctor exit 0, errors [], no marker, every file under .git byte-identical.
  - P2, HEAD's ledger blob deleted, then HEAD's commit deleted: doctor exit 1, exactly [GIT_FAILED], no marker, .git byte-identical. Control: plain git cat-file on the same book with the variable unset ran both the ext:: transport and the second remote's uploadpack (markers), so the setup reaches the fetch.
  - P3, init into an existing repository whose only ref names a missing commit (hasHistory's for-each-ref needs the object type): no transport or uploadpack marker. Control: plain for-each-ref with the variable unset ran both. init then gave GIT_FAILED with .git unchanged, after its commit step ran core.fsmonitor and filter.x.process (see below).
- What doctor's read calls (rev-parse, ls-tree, cat-file without --textconv or --filters, under --git-dir, --work-tree and --literal-pathspecs, stdio piped) can still reach:
  - Local file reads only: the repository config and every include.path and includeIf target, objects/info/alternates (any local path, read-only), refs, packed-refs, a gitfile or symlinked .git (the 316927bd INFO), and refs/replace (changes what an object reads as; the Architect's P2 `--no-replace-objects` item, INFO, not ruled). A FIFO in any of these is now cut at 10 s (S-2).
  - No route to the network and no write into .git on git that honours the variable. The transport helpers (uploadpack, ext::, ssh, credential helper, askPass, alternateRefsCommand) are reached only through a fetch, and the variable stops the only fetch a read can start. Hooks, fsmonitor, filters, pager, diff.external and gpg run on none of the read calls (P1 and P2). trace2 targets are honoured only from system and global config, never from the repository config (P1: no trace2 file). Auto gc and maintenance do not run after these subcommands.
  - On git below 2.45.0 without the April 2024 backport the variable is ignored, so S-1 stays open there (residual R-a below).
- init's git: init writes .git by design (its genesis commit). Its commit step (ls-files, add, commit) runs the repository's core.fsmonitor, filter drivers, hooks and signing, as every capdesk write does. ADR-0004 keeps the owner's hooks and signing, and this is the precondition 316927bd already named ("anyone who can write .git/config already runs code through the hooks every capdesk write runs"). Not new, not a CAP-008 surface. The lazy fetch in init's reads (hasHistory, committedCount, inHead) is closed by the same variable (P3, R2).
- INFO, not CAP-008: hasHistory treats a for-each-ref failure as "not a repository", so a repository whose only ref names a missing object is not refused as having history, and init goes on to its commit (which then fails, GIT_FAILED). Loud, writes no .git. For the CAP-007/ADR-0026 owner at the next touch.

## S-2 closed (time limit)
- gitRead passes timeout 10000 (GIT_READ_TIMEOUT_MS) and killSignal SIGKILL. timedOut is true only when the throw is an object whose code is "ETIMEDOUT"; nothing else of the throw is kept, so no message, path or stderr can leak through the new field. A git exit or another signal has code undefined and stays a plain failure.
- headState: the first and third calls map any failure to failed; the second (rev-parse --verify -q HEAD) maps a timeout to failed and any other failure to unborn, as before. So a FIFO at a ref or in the config can no longer turn HEAD into unborn and skip the HEAD prefix rule or flood UNCOMMITTED. headBlob and ls-tree failures already give GIT_FAILED. Every failure ends the git checks, so a run waits at most one limit (QE: 10.10-10.12 s at every read point, book unchanged, no git process left).
- The git() helper (gitInit, hasHistory, commitBook) has no limit, as ruled: the owner's hooks and signing prompts are never cut short. R5 pins both halves.
- INFO, NFR-01: output depends on timing only when one read takes over 10 s. A slow or cold disk with a large blob gives GIT_FAILED (exit 1, loud), never a false clean. The cold-cache time stays UNKNOWN - verify, as ADR-0004 records.

## Merge 8d4c791: no new risk
- git diff 2269d62 f4e745e is empty for src/core/book/lock.ts, writer.ts and src/core/positions/store.ts. The conflict was only codes.ts and codes.test.ts (55 codes, both sets kept; QE checked the docs table).
- CAP-064's readLock goes through readBookFile, which CAP-008 changed in one way: locate's lstat failing with an errno other than ENOENT is now "unreadable" with the errno, not "missing". readLock maps "missing" to "lock gone" and anything else to "held, not stale". So an unreadable lock path now reads as held instead of gone, and is never broken or removed. That is fail-safe and stricter than main. openRegular closes the descriptor on a non-regular or fstat failure, so no descriptor leaks.
- CAP-074's VERSION_FILE_MAX_BYTES cap only shrinks what a positions write can put in the book. doctor reads no new file.

## Residuals: ratings confirmed
- R-a MEDIUM, accepted by the Orchestrator under the delegation (2463fa21), deadline before the M0 release with the owner's git-floor decision. git below 2.45.0 without the backport ignores GIT_NO_LAZY_FETCH, so a hostile or partial-clone .git/config can still make doctor run uploadpack or a transport, reach the network and write .git, exactly as before the fix. Rating confirmed: same precondition as S-1 (write access to .git/config or a partial clone), loud GIT_FAILED in the benign case, nothing worse than before. One note for the owner's decision: --git-dir skips git's safe.directory ownership check (Architect), so on an unpatched git, doctor --book on a directory owned by another user would run that user's uploadpack. The owner names --book, so this stays inside R-a, but it is the reason to keep the deadline. Ubuntu 24.04's git 1:2.43.0-1ubuntu7.1 is the fixed build for CVE-2024-32004 and CVE-2024-32465 (USN-6793-1), but whether that patch set includes the GIT_NO_LAZY_FETCH commit is still UNKNOWN - verify; the same holds for Apple's git.
- R-b LOW, folded into R-a. SIGKILL stops git, not a process git started. On git that honours the variable the read calls start no process (P1 and P2: no helper, hook, pager or filter ran). The only grandchild a read can start is a lazy-fetch shell on git without the backport, which is R-a.
- R-c LOW, accepted under the delegation, carried to CAP-009's plan (2463fa21). init's and step 5's git calls, reads included, still hang on a FIFO in the config or a ref. Precondition: a write into .git. Availability only, on an interactive command the owner can interrupt. If a write is interrupted while it holds the lock, takeLock breaks a lock whose pid is dead on this host, once, with a warning, so the book recovers. Owner: the Orchestrator (CAP-009 Tech Lead plan).
- QE G2 INFO, confirmed. The shrunk guard's name claims a bounded heap for big lines, which neither guard proves; the 48 MiB all-LF tests prove laziness (QE M1). No byte bound is a code property under gf-arch32. No security effect, because the ledger is not bounded by design and J7 is accepted. Narrow the test name at the next touch; not a merge condition.
- QE G1: closed by f4e745e.

## Earlier risks J1-J7: unchanged
- J1 gitRead containment: PASS, strengthened (time limit, no lazy fetch); the fixed refusal, hex check, maxBuffer 64 MiB and one GIT_FAILED are unchanged.
- J2 call list, J3 NFR-14, J4 the per-component residual, J5 criterion 30 (the ENXIO pointer stays LOW, before M0), J6 R3: unchanged; the integration round touched no read.ts, scan.ts, doctor.ts or config.ts code, only git.ts and index.ts.
- J7 ledger memory: LOW, accepted (5db0f63f), unchanged; the guard shrink changes a test, not chain.ts.
- The accepted LOW items in 316927bd and 5db0f63f stand: HEAD's ledger over 64 MiB, the garbage branch ref (unborn), QE gap A, and the listDir plus J5 pointer.

## For the Orchestrator
- Result PASS_WITH_RISKS. Required fixes: none. CAP-008 can go to Ready for UAT.
- Already accepted, no new action: R-a MEDIUM (2463fa21, before M0), R-c LOW (CAP-009 plan), J7 and the other LOW items (5db0f63f).
- Needs the owner's acceptance through the delegation: R-b LOW (folded into R-a), QE G2 INFO (rename the test at the next touch), the hasHistory INFO (CAP-007/ADR-0026 owner).
- No board, ticket, queue, ADR or code edit was made.
