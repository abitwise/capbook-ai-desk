---
id: 20261129T211226Z-security-nfr-decision-316927bd
kind: decision
by: security-nfr
at: 2026-11-29T21:12:26.756Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - NFR-14
  - NFR-04
  - NFR-10
  - ADR-0004
  - ADR-0026
supersedes: 
seal: sha256:73b2c1b431b3447f76105d5862c2a5ff2da248d6af7b6d6676f821623f1a8ca0
---

Security/NFR, subtask cap-008-sec, CAP-008 `doctor`. Reviewed branch grugops/ticket-to-pr-CAP-008 at 6547ace (base a5ee32c), read-only with git show/diff. Read: CAP-008.md criteria 1-30 (gf-plan50), Tech Lead df5818f9 (section J) and 78ba28ac, engineer 2ec426c6 and 2388a0d2, QE 0beb91ac and e3ef6544, Orchestrator 7702dfdf, NFR-04, NFR-10, NFR-14. Probes ran on a build of 6547ace extracted with git archive into the scratchpad, git 2.53.0, Node 26.12.1, Linux, not root. The full suite was not run again (QE e3ef6544: 2644/2644).

## Result: PASS_WITH_RISKS
No required fix. One MEDIUM (S-1) and the LOW items below need the owner's acceptance, which the Orchestrator gives under the delegation. Once S-1 is accepted with its deadline, or fixed, CAP-008 can move to Ready for UAT.

## New risks
S-1 MEDIUM. A repository config can make doctor's read-only git calls run a command, reach the network and write into `.git`. Verified.
- How: with `extensions.partialClone` (or `remote.<n>.promisor`) set in `.git/config` and an object missing, git lazy-fetches the object from the promisor remote. A local-path remote runs `remote.<n>.uploadpack` through the shell.
- Probe 1: book b2, HEAD's ledger blob deleted, `remote.origin.uploadpack = "touch MARKER; false"`. `capdesk doctor --json` gave exit 1 and GIT_FAILED, and MARKER was created. The trigger was cat-file in headBlob.
- Probe 2: HEAD's commit object deleted. MARKER was created by the first reads, headState's `rev-parse --verify -q HEAD^{commit}`.
- The same runs with GIT_NO_LAZY_FETCH=1, and plain git with `--no-lazy-fetch`, created no marker and still gave GIT_FAILED.
- On a real promisor remote, the fetch also writes objects into `.git/objects` and reaches the network. That breaks criterion 25 ("writes nothing", `.git` included) and the product rule "no network except the price provider and the notifier". A non-hostile book hits this only as a partial clone whose HEAD blobs were not checked out, for example a sparse checkout.
- Severity: MEDIUM, not the ASVS L1 default of high. doctor builds no command string: execFile, fixed argv, no shell. The source is `.git/config`, which ADR-0004 treats as the owner's (hooks and signing are never bypassed). Anyone who can write it already runs code through the hooks every capdesk write runs, and through core.fsmonitor on the owner's own `git status`. doctor adds a place where that code runs, not a new privilege. Override owner: the owner, through the Orchestrator's delegation. If the Orchestrator rejects the override, treat S-1 as HIGH and a required fix.
- Fix direction, for the Architect (ADR-0004 item 5 gains "no lazy fetch"):
  - (a) set GIT_NO_LAZY_FETCH=1 for git children. src/core may not read process.env (ADR-0002), so the CLI entry sets it. It is a no-op on git older than 2.44.
  - (b) add `--no-lazy-fetch` to gitRead's fixed flags. Git older than 2.44 then always gives GIT_FAILED (exit 1, loud): Ubuntu 24.04 ships 2.43, and Apple's git is older. That needs a git floor in ADR-0016, which has none today.
  - Optional, the same precondition: `--no-replace-objects`, so refs/replace cannot change what HEAD's blobs read as.
- Deadline: before CAP-009 merges, because step 2a runs these reads inside every write, under the lock. If M0 releases first, before the release. Recommendation: fix it rather than leave it accepted, because the fix is about one line once the Architect picks (a) or (b).

S-2 LOW. gitRead has no timeout. Probe: `.git/config` with `include.path` naming a FIFO made doctor hang. The run was killed by `timeout 15`, with exit 124. A FIFO as `.git/config` or `.git/HEAD` should hang the same way (not probed). The precondition is the same as S-1, and commitBook's git already has the same exposure. Fix direction: give gitRead's execFileSync a `timeout`, so a hang becomes failed, which gives GIT_FAILED. Deadline: before CAP-009 merges (step 2a would hang while holding the lock).

## The git boundary (main new trust boundary): what holds
- execFileSync("git", argv) with no shell. The fixed flags `--literal-pathspecs`, `--git-dir=<root>/.git` and `--work-tree=<root>` override GIT_DIR and GIT_WORK_TREE. stdio is piped, so git starts no pager: no TTY.
- The argv is fixed except in two places. The ledgered path comes after `--` under literal pathspecs. The blob id is checked against `/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/` before cat-file. HEAD is a literal, so no ref name can reach argv as an option.
- The subcommand allow-list throws a fixed TypeError before anything runs. cat-file `--textconv` and `--filters` are refused. Every throw is caught, and nothing of it is kept.
- Probe 3: book b5 with these set: core.fsmonitor, core.pager plus pager.{ls-tree,cat-file,rev-parse}, core.hooksPath (pre-commit, post-checkout, post-index-change, reference-transaction, fsmonitor-watchman, post-rewrite), diff.external, filter.x.{clean,smudge,process} with `* filter=x` in info/attributes, credential.helper, core.sshCommand, core.askPass, gpg.program, core.editor, sequence.editor, uploadpack.packObjectsHook and core.alternateRefsCommand. doctor exited 0 and no marker was written. Control: `git status` on the same book ran the fsmonitor and filter scripts. So S-1 (lazy fetch) is the only config route found that runs code.
- INFO: a `.git` that is a gitfile or a symlink is followed by `--git-dir`, so doctor reads another repository. Only booleans and hashes come out of it. The same precondition as S-1.

## R3: nothing worse (confirmed)
- loadConfig has two callers: main.ts bookGate (read commands) and writer.ts onLockedBook:300. Both refuse on `!ok` before any write, and onLockedBook releases the lock in `finally`.
- Before: a config open, fstat or read error was rethrown. That gave INTERNAL_ERROR exit 1 with err.message (the absolute path) and stack lines.
- Now: CONFIG_INVALID `the config file cannot be read (<ERRNO>)` with an ASCII-checked errno, exit 2, and the descriptor closed. That is strictly better containment, and it matches NFR-10.
- doctor's readConfig defaults autocommit to true on any failure, so it fails toward more checks.
- INFO: an environmental errno such as EIO now exits 2 instead of 1. Not a security issue.

## J list (df5818f9 section J)
1. gitRead containment, the fixed refusal, the hex check before cat-file, maxBuffer 64 MiB and at most one GIT_FAILED: PASS (code read, plus the git-read and doctor-seam tests). The one gap is S-1.
2. The call list: PASS. Every fs call in read.ts locate, the opener, the read and hash loops, close and walkBook sits in a try, keeps only an ASCII errno, and never keeps err.message. open.ts notABookEntry lstats inside a try. config.ts imports no node:fs. listDir is unchanged (see below).
3. NFR-14: PASS. lstat is used per component, the open is O_RDONLY|O_NONBLOCK|O_NOFOLLOW plus fstat, the walk descends only real directories, and `.capdesk/lock` is listOnly. Untracked entries, forged paths and install paths that fail spellingFault are never opened (spellingFault covers every rule in components(), so no TypeError can come from book text). The open recorders are in scan, doctor-seam and QE.
4. R-066-2 per-component residual: closed for the config read (readBookFile goes through locate). The ancestor swap stays the accepted residual.
5. Criterion 30: PASS in config.ts and hashBookFile. INFO residual: readBookFile and readListedFile still say `cannot be read (ENXIO)` (QE gap 8). See the pointer below.
6. R3: PASS, above.
7. Ledger memory: LOW, accept (see below).
8. gf-arch37: PASS. The reviver runs before any canonicalJson or sha256 call, lineEntry sits inside a try, and the install list uses the same reviver.
9. The CAP-064 caller-watch greps at 6547ace: readListedFile 2, appendEntry 2, trigger (a) 4 (init.ts:176 and :189, store.ts:45 and :52). All unchanged.
10. core.fsmonitor: PASS (probe 3 and the git-read test). The gf-arch24 UNKNOWN is closed for rev-parse, ls-tree and cat-file. Lazy fetch is S-1.
11. Globals and ADR-0002: PASS. node:fs and node:child_process are imported only in the base list. chain.ts, scan.ts and doctor.ts use no host global beyond Buffer and TextDecoder. `.message`, `.stderr`, `.stdout` and `.stack` appear only once, in a read.ts comment.
12. gf-arch42 P2: inherited through parseBook. doctor parses no other YAML.

## J7, ledger memory: LOW, accept
- The lazy cursor is verified in code. `bytes.indexOf(LF, start)` with subarray views, HEAD walked in step, stop at the first failure, and no array of lines. QE measured about 3.3 times the ledger in memory, linear, with no heap abort up to 256 MiB of LF.
- readBookFile holds the ledger about 3 times over for a moment (QE gap B: the chunks, then Buffer.concat, then the Uint8Array copy). LOW, accept. Recommendation: hold one copy (for example a single fstat-sized buffer, or copy only below the pool size). CAP-009 should do this, because step 2a reads the ledger on every write.
- The ledger has no bound by ADR-0004 gf-arch32. A real book adds about 360 bytes per entry. A hostile size needs a commit or a pull of the same size into git itself. HEAD's ledger over 64 MiB gives GIT_FAILED, which is loud. LOW, with the gap 3 deadline.

## Accepted LOW items: confirmed LOW
- A committed ledgered file over 64 MiB gives GIT_FAILED (QE gap 3). Loud, never a false clean. No command on main writes such a file. Deadline: before CAP-009 merges, or earlier if a ticket adds a core writer with no cap at or below 64 MiB. Agreed.
- A garbage branch ref reads as unborn. Under autocommit true, every ledgered path is UNCOMMITTED (exit 2). It also skips rule f. With autocommit false, a cut ledger tail still shows on disk as FILE_UNTRACKED, FILE_MODIFIED or FILE_MISSING. Faking it needs a write to `.git`, which could rewrite HEAD anyway. Agreed LOW; CAP-009's step 2a rules on it.
- QE gap A: an unsearchable book root or `.capdesk` gives NOT_A_BOOK with no errno (ADR-0026 gf-arch26). The message misnames the fault, but the exit is 2 and it is not a false clean. The message names only the argv directory, as notABook already does. LOW. Owner: the Architect or BA/PM.

## listDir pointer (read.ts, CAP-015, used by versions.ts candidates and nextNumber): LOW
- What it does: it drops an entry on any lstat failure. On Linux the realistic cause is a version directory that cannot be searched, and then every child's lstat fails.
- readVersion then finds no candidate and gives FILE_MISSING without an errno. That is loud but misleading, not a false clean.
- nextNumber counts too few, but creating a file in a directory that cannot be searched fails (EACCES), and O_EXCL catches a number collision. So nothing is overwritten.
- doctor does not call listDir, and from 6547ace on it reports the same state itself (FILE_UNTRACKED or FILE_MODIFIED with the errno).
- Where it belongs: not CAP-008. One small read.ts hardening change together with the J5 ENXIO pointer (readBookFile and readListedFile give the not-regular class for ENXIO and EOPNOTSUPP), with its own Security check. If CAP-009's plan touches read.ts, it can go there. Deadline: before the M0 release.

## Information leakage: PASS
- Every message is fixed text or fixed text plus an errno that matches `^[A-Z][A-Z0-9_]*$`. The GIT_FAILED message and hint are fixed. gitRead keeps no stdout, stderr, message or stack. The config `reason` comes from parseBook's fixed REASONS.
- `file` holds only book-relative names: names from the walk, install paths that passed spellingFault, or LEDGER_FILE. A forged or outside path gives a finding that names `.capdesk/install.json` or `.capdesk/ledger.jsonl`. Names are escaped on output (ADR-0007), and QE's marker tests found no file text, outside path or thrown text.
- The one path in output is NOT_A_BOOK's argv directory, which existed before this change.

## D1-D10
- D1 and D2: closed by gf-arch45 and gf-plan50.
- D3 and D4: fixed in eab746e. The garbage-ref residual is accepted (above).
- D5, D6, D8 and D10: no risk.
- D7: INFO. The hints name `capdesk ledger adopt`, which is not built until CAP-009. They should land together in M0.
- D9: INFO. An approval with no items or repeated items is accepted, consistent with buildApproval.
None is open as a security risk.

## Other INFO
- doctor runs 2 git processes per ledgered path (ls-tree, then cat-file). This is linear, and NFR perf is n/a.
- The walk's depth is bounded by PATH_MAX (ENAMETOOLONG is reported as an errno).

## For the Orchestrator
- Owner acceptance (delegation) needed: S-1 MEDIUM (deadline: before CAP-009 merges or the M0 release; fix recommended; Architect picks (a) or (b)); S-2 LOW (same deadline); J7 and gap B LOW; the listDir and J5 pointer LOW (before M0, its own change). The confirmed accepted LOW items stand.
- If S-1 is accepted: CAP-008 can move In Security/NFR -> Ready for UAT. Compliance hand-off: compliance_regime is not set, and doctor handles no personal or payment data. The book holds investment data, but doctor only hashes it and never echoes file text, so no Compliance review is needed for this change.
- No board, ticket, queue, ADR or code edit was made, and nothing was committed. Scratch files were removed.
