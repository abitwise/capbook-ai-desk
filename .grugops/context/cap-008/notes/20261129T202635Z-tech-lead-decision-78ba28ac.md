---
id: 20261129T202635Z-tech-lead-decision-78ba28ac
kind: decision
by: tech-lead
at: 2026-11-29T20:26:35.244Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
supersedes: 
seal: sha256:0c94778731d61ba0c7b0646452cab6627b067e6c147cc77127850b99a8927dd9
---

Tech Lead plan amendment, CAP-008 `doctor`, subtask cap-008-tl11, 2026-11-29. It AMENDS plan df5818f9 (20261129T191842Z-tech-lead-decision-df5818f9) after QE FAIL 0beb91ac (20261129T201517Z-qe-e2e-observation-0beb91ac). df5818f9 still applies except where this note says otherwise. The engineer reads df5818f9, the engineer note 2ec426c6 and this note. It is a fix round of the same ticket at the same level. It is not an escalation and carries no `Move:` line.

Base: branch `grugops/ticket-to-pr-CAP-008` at 34d46ae (engineer 2af47cd plus QE's test commit). Level SENIOR, adapter `grugops-software-engineer-senior`. The Orchestrator ruled that both MEDIUM gaps are fixed, not accepted. This round: gaps 1, 2 and 4 are fixed in code. Gap 3 is accepted with a deadline (see R). Gaps 5, 6 and 7 are wording for BA/PM and the Architect (see W).

Sources read at 34d46ae with `git show`: src/core/book/{read,scan,chain,git,doctor,versions,ledger}.ts, test/helpers/doctor.ts, test/cli/doctor-seam.test.ts, test/core/book/{read-walk,git-read,config-race-qe}.test.ts, docs/commands.md (doctor section). Also ADR-0004 (line 53, gf-arch24 items 1, 2 and 5, the gf-arch32 and gf-arch35 bullets, and Consequences line 361), CAP-008.md (Scope, criteria 4, 17, 18, 22 and 29) and the QE, engineer and Orchestrator notes in cap-008. git 2.53.0 behaviour was measured in scratch repositories (R4 below).

## Gap 1, MEDIUM: an entry whose lstat fails is reported, never dropped (T1-A, T3-A)
Owned: plan T1 said "an lstat failure drops the entry". That assumed a concurrent delete, and it hid the contents of a directory that can be read but not searched (mode 0644).

Ruling: drop only on ENOENT. Any other errno is reported at the entry whose lstat failed. Each case is already covered by ADR-0004 gf-arch24 item 2 and the CAP-008 Scope, so NO Architect line is needed:
- An entry whose lstat fails is listed by its parent, and every parent is a real directory. So under "Exact names" it is present. FILE_MISSING would contradict that.
- At a ledgered path, every table row except "nothing" is FILE_MODIFIED: regular but the read fails, not regular, or a directory. "nothing" is ruled out, because the name was listed and the errno is not ENOENT. So the finding is FILE_MODIFIED with the existing message class `the ledgered file cannot be read (<ERRNO>)`, the row "regular, but the open or read fails".
- Anywhere else, the type is unknown. If it is not a directory, "Everywhere else" gives FILE_UNTRACKED. If it is a directory, it cannot be descended, and "a directory the walk cannot list" also gives FILE_UNTRACKED with the errno. Either way the finding is FILE_UNTRACKED at the entry's own path, new message class `the entry cannot be inspected (<ERRNO>)`, hint and blocking by location as today.
- A ledgered path below an entry that carries an errno (an uninspectable entry, or a directory that cannot be listed, mode 000 included) is FILE_MISSING, as "Exact names" says. To meet "never FILE_MISSING without an errno", the message names the errno: new class `the ledgered file cannot be reached (<ERRNO>)`. The plain class `a ledgered file is missing` stays for a path below a symlink or a file, or a path that is simply absent (criterion 17 unchanged).
- Dropped alternative: marking the PARENT directory "cannot be listed". It turns a listed name into FILE_MISSING, which contradicts "Exact names", and it needs a special case for the root, which has no entry of its own. The per-entry rule does neither. A 0644 directory with N entries gives N findings, which is consistent with no cap (NFR-04). The Orchestrator's example message was "for example"; this ruling replaces it.

T1-A, src/core/book/read.ts:
- walkBook: in the lstat catch, `ENOENT` gives `continue`. Any other errno (via errnoOf) pushes `{path, raw, utf8, kind: "other", errno}`. That entry is not descended, because its kind is not dir. Update the WalkEntry `errno` doc comment: "a directory that could not be listed, or (kind other) an entry whose lstat failed".
- locate: in the lstat catch, `ENOENT` gives `{ok: false, reason: "missing"}`. Any other errno gives `{ok: false, reason: "unreadable", errno}`. This touches readBookFile and hashBookFile for every caller: config (`cannot be read (<ERRNO>)`), readHeads (its unreadable branch), install.json, install-listed paths (`the installed file cannot be read (<ERRNO>)`) and the ledger (`CHAIN_BROKEN the ledger cannot be read (<ERRNO>)`). Every one of those already has an unreadable branch. The readdir branch of locate is unchanged.
- listDir is NOT changed. It still drops an entry on any lstat failure. It is a CAP-015 function used by versions.ts `candidates`. See the pointer in P.
- Root readdir failure (visit's return value at the root is discarded) is NOT handled. It can only happen in a race: the ledger read listed the root a moment earlier. Even then the walk is empty, so every ledgered path gives FILE_MISSING, which is not a false clean. Dropped under coding rule 8, and covered by the ADR-0004 item 1 transient-findings sentence.

T3-A, src/core/book/scan.ts:
- atLedgered: when `entry.errno !== undefined`, return FILE_MODIFIED `the ledgered file cannot be read (<errno>)`, MODIFIED_HINT, BEFORE the `entry.kind !== "file"` check. hashBookFile is not called.
- atLedgered when `entry === undefined`: check the ancestors of `file` (each "/" prefix, shortest first) in byPath. If one has `errno`, return FILE_MISSING `the ledgered file cannot be reached (<errno>)`, MISSING_HINT. Otherwise keep today's `a ledgered file is missing`. At most one ancestor carries an errno, because an errno entry is never descended. No new fs or git call is made. Pass byPath (or a lookup function) into atLedgered.
- untracked(): check errno before the lock message. `errno` with kind dir gives `the directory cannot be listed (<errno>)` (today's text). `errno` with any other kind gives `the entry cannot be inspected (<errno>)`. The lock-file early return stays first: it only fires for kind "file", and an errno entry has kind "other", so a `.capdesk/lock` whose lstat fails is reported with the lock hint (ADR gf-arch29: the lock is ignored only when lstat shows a regular file or nothing). The install-ignored check stays where it is.
- docs/commands.md doctor section: add the two message classes to the FILE_UNTRACKED and FILE_MISSING lines, and add one sentence: "An entry whose lstat fails with an error other than ENOENT is reported at its own path with that code." Run prettier --check.

Declared test edits (2 files, both CAP-008's own; QE's test/cli/cap008-doctor-qe.test.ts stays byte-unchanged):
1. test/cli/doctor-seam.test.ts:223-235, the test "lstat throwing drops the entry: FILE_MISSING with no errno ...". It pins D3. New title: "lstat throwing is reported: FILE_MODIFIED with the errno, exit 2, nothing echoed". It expects `[["FILE_MODIFIED", "instruments.yaml", "the ledgered file cannot be read (EACCES)"]]` (code, file, message). The forged-text assert is kept.
2. test/helpers/doctor.ts, fullSnapshot and describeEntry: today an lstat EACCES inside a 0644 directory throws in the snapshot, so runDoctor cannot run there. describeEntry catches an lstat failure and returns `uninspectable <code>`. The walk's `lstatSync(childAbs).isDirectory()` is guarded the same way (not a directory). This is an extension only: every input that did not throw before gives the same output.

Red-first tests (NEW files):
- test/core/book/read-walk-errno.test.ts, with `vi.mock("node:fs")` pass-through plus an lstat fault by exact path, as in read-walk.test.ts:
  - Given a real dir `notes` (mode 0644, skipIf root) holding `secret.txt`, when walkBook runs, then it yields `notes` (dir, no errno) and `notes/secret.txt` with kind other and errno EACCES. Red today: the entry is dropped.
  - Given lstat stubbed to throw EIO at `u.txt` (runs as root too), then `u.txt` is yielded with kind other and errno EIO. With ENOENT, it is not yielded. With code `"E" + LF + "X"`, errno is UNKNOWN. The error message holds `a` + LF + `capdesk: OK: forged`, and JSON.stringify of the result never holds `forged`. Red today: EIO and UNKNOWN.
  - Given the same 0644 `notes`, when hashBookFile and readBookFile read `notes/secret.txt`, then each gives `{ok: false, reason: "unreadable", errno: "EACCES"}`. With the EIO stub, errno is EIO. With ENOENT, the result is missing. Red today: missing.
  - Every chmod is restored in afterEach, so the temp dirs can be removed.
- test/cli/doctor-unsearchable.test.ts. The dist bin cases go through runDoctor (with the edited helper, snapshot equal); the in-process cases use `run(argv, io)` with `vi.mock("node:fs")` as doctor-seam does. The 0644 and 000 cases are skipIf(root):
  - QE repro: a fresh book plus `notes/secret.txt`, then `chmod 0644 notes`. Result: exit 2 and exactly `[FILE_UNTRACKED, notes/secret.txt, "the entry cannot be inspected (EACCES)"]` with the non-core hint and blocking per location. Red today: exit 0.
  - testWrite `prices/2026-01-02.yaml`, then `chmod 0644 prices`. Result: exactly `[FILE_MODIFIED, prices/2026-01-02.yaml, "the ledgered file cannot be read (EACCES)"]`. No FILE_MISSING. Red today: FILE_MISSING with no errno.
  - testWrite a two-level path (for example `docs/sub/x.txt`, or any two-level path the writer accepts), then `chmod 0644 docs`. Result: exactly `FILE_UNTRACKED docs/sub "the entry cannot be inspected (EACCES)"`, then `FILE_MISSING docs/sub/x.txt "the ledgered file cannot be reached (EACCES)"`, in that order. Red today.
  - testWrite `locked/x.txt`, then `chmod 000 locked`. Result: exactly `FILE_UNTRACKED locked "the directory cannot be listed (EACCES)"`, then `FILE_MISSING locked/x.txt "the ledgered file cannot be reached (EACCES)"`. Red today: the second message has no errno.
  - In process: lstat stubbed EIO at an untracked root `u.txt` gives exactly `FILE_UNTRACKED u.txt "the entry cannot be inspected (EIO)"`. ENOENT gives exit 0. EIO at `.capdesk/lock` (a regular lock file present) gives exactly `FILE_UNTRACKED .capdesk/lock` with the lock hint. Stdout and stderr hold no `forged`. Red today: exit 0.
  - Optional (QE coverage note): one in-process clean `run(["doctor", "--book", root], io)` asserting the text line `no findings (1 ledger entries, 6 ledgered paths)`. It covers `doctorCommand.text`, and functions go back to 100%.

## Gap 2, MEDIUM: walk the ledger lazily (T2-A)
Ruling: chain.ts no longer builds an array of line views. One lazy walk goes over the disk ledger and HEAD's ledger together, line by line, and stops at the first failing line. checkChain's working memory beyond its inputs is then one line, the hash state and the entries accepted so far (needed for replay). An all-LF ledger fails at line 1 after O(1) work.

ADR-0004 gf-arch32 is kept: the ledger still has NO byte bound, and readBookFile still reads it whole with `Number.MAX_SAFE_INTEGER`. So the held memory is the ledger bytes plus HEAD's ledger blob (64 MiB at most, B8), and that stays accepted as J7. Only the per-line amplification (about 90 times the ledger size) goes. Streaming the ledger read itself is a bigger change, and it is dropped.

T2-A, src/core/book/chain.ts: replace splitLines and headFault with an in-place cursor (`bytes.indexOf(LF, start)`). For k = 1, 2, ...:
1. If the disk has no bytes left: k = 1 fails (rule a: 0 bytes fails at line 1). Otherwise k fails if HEAD has an LF-terminated line k. Otherwise the check is done, ok.
2. A disk segment with no LF (torn) fails at k.
3. lineEntry (unchanged, inside the same try/catch) fails at k.
4. If HEAD has an LF-terminated line k and its bytes differ from disk line k, fail at k. HEAD's unterminated tail is ignored, as today.
The result is the same smallest failing line as today, so every chain.test.ts case and every criterion 3 and 8-13 case passes unedited. checkChain's signature and result shape do not change. It never throws.

Tests (NEW test/core/book/chain-lazy.test.ts). The memory cases run in a child process, `spawnSync(process.execPath, ["--max-old-space-size=256", ...])`, as config-race.test.ts:230 does with dist modules, each with an explicit 60 s timeout. The pass condition is `signal === null`, `status` as expected and stdout that parses. A heap abort shows as SIGABRT or status 134 with no JSON, and it is the red result:
- Red: a child script imports dist/core/book/chain.js. With 48 MiB of LF bytes, `checkChain(lf, null)` gives `{ok: false, line: 1}`. With a valid one-line ledger (dist ledger.js makeEntry/entryLine) and headBytes = 48 MiB of LF, the result is `{ok: false, line: 1}`. The child exits 0 and prints both. Red today: the heap aborts.
- Red: the dist bin as `node --max-old-space-size=256 dist/cli/index.js doctor --book <root> --json` on a fresh book whose ledger is overwritten by 48 MiB of LF. Result: exit 2 and JSON with exactly 1 finding, `CHAIN_BROKEN` line 1. fullSnapshot is equal before and after (use the helper's fullSnapshot with a local spawnSync, because runDoctor takes no node flags). Red today: exit 134, no JSON.
- Guard (green before and after; it proves gf-arch32 is kept): in a child at 256 MB, a valid ledger of 36 entries, each with a 1 MiB ASCII `command` (about 36 MiB), gives `{ok: true}` with 36 entries. The same with headBytes = its first 35 lines is ok. Changing one byte of HEAD's line 7 gives line 7.
- Guard, in process: a valid 10,001-entry ledger is ok. HEAD 2 lines longer than the disk gives disk lines + 1. A torn disk line n with HEAD holding n lines gives n. 1 valid line plus 3 extra LF bytes gives 2.
- Gate, by hand and not in npm test: QE's 100,001-entry valid ledger (36 MB) through the dist bin. Report the exit code, wall time and peak RSS (from `process.resourceUsage().maxRSS` in a child wrapper) in the PR. Expect at most QE's 33 s and 274 MB.

## Gap 4, LOW (D4): folded into this round, because it is small (T4-A)
Measured on git 2.53.0 (scratch repositories):
- `rev-parse --verify -q HEAD` resolves to an id for a lost commit object, a detached all-zero HEAD and a HEAD naming a tree. `HEAD^{commit}` then fails.
- An unborn branch and a branch ref holding garbage both fail `rev-parse --verify -q HEAD`, and every allowed subcommand (rev-parse, cat-file, ls-tree) sees them the same way.

T4-A, src/core/book/git.ts headState: after `rev-parse --git-dir`:
- if `rev-parse --verify -q HEAD` fails, return unborn;
- otherwise `rev-parse --verify -q HEAD^{commit}` decides: commit, or failed.
That is one more git call, through gitRead, still rev-parse only. Remove the `shortcut:` comment and write the residual in its place.

Residual, recommend the Orchestrator accept it as LOW under delegation: a garbage branch ref still reads as unborn. Telling it apart needs a subcommand outside ADR-0004 item 5's list (symbolic-ref, show-ref, for-each-ref) or a read inside `.git`. Either would take an Architect line and a Security review, which is not small. It is not a false clean: under autocommit true, every ledgered path is UNCOMMITTED (exit 2).

doctor.ts is unchanged: the failed state already gives GIT_FAILED, skips rule f and gives no UNCOMMITTED. docs/commands.md: the GIT_FAILED line adds "or HEAD names an object that is not a commit".

Tests (NEW test/core/book/git-head.test.ts, real git):
- Red: headState gives failed for each of these: makeBook with HEAD's loose commit object deleted; `.git/HEAD` set to 40 zeros (detached); `.git/HEAD` set to the id of `HEAD^{tree}`.
- Red at the CLI (runDoctor): the lost-commit book gives exit 1 and exactly `[GIT_FAILED]` with the fixed message. There is no UNCOMMITTED and no CHAIN_BROKEN.
- Guard: a fresh `git init` gives unborn. `refs/heads/<branch>` holding `garbage` gives unborn; the test title names this as the accepted residual. The existing git-read.test.ts headState cases and doctor-seam's rev-parse fault row pass unedited.

## R. Gap 3, LOW (cat-file over 64 MiB): recommend ACCEPT with a deadline; no code now
- Exposure in M0: every core writer is bounded below 64 MiB, or will be. Input reads are 1 MiB (ADR-0026). config and state are 65536 bytes. Versions are 16 MiB by gf-arch39 VERSION_TOO_LARGE, owner-approved and built by CAP-010 (not on main yet). The ledger blob in HEAD reaches 64 MiB at about 180,000 entries (about 360 bytes each). Run and report artifact sizes are `UNKNOWN - verify`. On a book that doctor sees today, the failure is GIT_FAILED (exit 1), which is loud, not a false clean.
- Deadline: before CAP-009 merges, or in CAP-009's plan. CAP-009 inherits item 5 through step 2a (ADR-0004 Consequences line 361). If step 2a treats GIT_FAILED as blocking (`UNKNOWN - verify` in CAP-009's plan), one large committed file would stop every write. The deadline is also brought forward by any earlier ticket that adds a core writer with no cap at or below 64 MiB.
- Fix direction, for the Architect and Security to rule (it changes how item 5 reads HEAD, not what decides):
  - For an intact path (disk sha256 equals the ledger), compare HEAD's blob id from `ls-tree` with git's blob id of the disk bytes. Compute that id during the existing streamed hash: the header `blob <size>\0`, with the size from fstat, and the hash algorithm from `rev-parse --show-object-format`. No blob read.
  - Otherwise use a bounded `cat-file`. Raising maxBuffer to the blob size was rejected: memory would follow a hostile commit.
  - Rule f's ledger blob stays capped at 64 MiB (B8).

## W. Gaps 5, 6 and 7: wording
- Gap 5 (ACTION BA/PM, criterion 22, second sub-bullet). Replace "Each entry has exactly the keys `code`, `message`, `file` and `hint`, plus `field` on the config finding only." with: "Each entry has exactly the keys `code`, `message`, `file` and `hint`, except the config finding. That finding is passed through as the config check returns it (ADR-0004 gf-arch32): exactly `code`, `message`, `file` and `field`, with no `hint`." Do not add a hint in code: loadConfig's output is shared by every command, and gf-arch32 says "as the config check returns them". No Architect line.
- Gap 6 (ACTION BA/PM, criterion 29). Replace "A unit test that records the bytes the book read reads shows at most 65537 bytes read from `.capdesk/install.json`." with: "A unit test that records the bytes the book read reads shows that the install check reads at most 65537 bytes of `.capdesk/install.json`. When `.capdesk/install.json` is itself ledgered, the scan also hashes it as a ledgered file (ADR-0004 gf-arch32: streamed, holding no bytes, no cap). That second open is not part of this bound." No Architect line: gf-arch35 already says "never held or parsed beyond".
- Gap 7 (NEEDS an Architect line, non-blocking for this dev round, before QE re-review). ADR-0004 gf-arch24 item 2 "Paths listed in `.capdesk/install.json`" does not name an ABSENT listed path. Proposed line: "(gf-archNN) A listed path where lstat finds nothing gives `INSTALL_DRIFT` naming that path. A listed path that is not unchanged is not ignored, so it is also reported by the rules above: `FILE_UNTRACKED` when it is not ledgered." Proposed editorial edit in the same amendment, ADR-0004 line 53: "and the paths listed in `.capdesk/install.json`" becomes "and the unchanged paths listed in `.capdesk/install.json` (gf-arch24 item 2)". Then ACTION BA/PM, criterion 4, append: "For `INSTALL_DRIFT` the fixture lists an absent `AGENTS.md`. A listed file whose bytes changed is not ignored, so it gives `INSTALL_DRIFT` and `FILE_UNTRACKED`, both naming it." The code stays as built (D1). If the Architect rules otherwise, the D1 branch in doctor.ts changes in a follow-up.
- Optional ACTION BA/PM (recommended, gap 1 as criterion text), criterion 18 append: "**Given**, when the tests do not run as root, a fresh book with `notes/secret.txt` and `notes` at mode 0644, **then** exactly 1 finding: `FILE_UNTRACKED` naming `notes/secret.txt`, with `EACCES` in its message. **Given** a book where the test command wrote `prices/2026-01-02.yaml` and `prices` is then set to mode 0644, **then** exactly 1 finding: `FILE_MODIFIED` naming `prices/2026-01-02.yaml`, with `EACCES` in its message. **Given** a book where the test command wrote `locked/x.txt` and `locked` is then set to mode 000, **then** exactly 2 findings, in this order: `FILE_UNTRACKED` naming `locked`, then `FILE_MISSING` naming `locked/x.txt`, each with `EACCES` in its message." The tests above already cover it, so dev is not blocked.

## C. Files this round (10)
- src (4): src/core/book/read.ts (T1-A), src/core/book/scan.ts (T3-A), src/core/book/chain.ts (T2-A), src/core/book/git.ts (T4-A). doctor.ts, config.ts, versions.ts and the CLI are unchanged.
- docs (1): docs/commands.md (doctor section: 2 message classes, the lstat sentence, the GIT_FAILED cause).
- New tests (4): test/core/book/read-walk-errno.test.ts, test/cli/doctor-unsearchable.test.ts, test/core/book/chain-lazy.test.ts, test/core/book/git-head.test.ts.
- Declared edits (2): test/cli/doctor-seam.test.ts:223-235 and test/helpers/doctor.ts (fullSnapshot and describeEntry), as above.
- Every other test file stays byte-unchanged, including QE's test/cli/cap008-doctor-qe.test.ts and the 4 declared files of df5818f9 (already edited in 2af47cd). One commit per task. Each commit message names its declared edit.

## G. Gate (df5818f9 section I, plus)
- `npm ci`; `npx eslint . --ignore-pattern '.claude/'`; `npm run typecheck`; `npm run build` (BEFORE npm test: the child tests import dist); `npm test` (0 failed, lines >= 80%); `node scripts/check-licences.mjs`; `npx prettier --check <every changed file>`; skip count via `--reporter=json` plus skip-integrity. The new skipIf(root) cases are platform skips: N stays 0 on Linux as non-root.
- `git diff 34d46ae --stat -- test/` shows only the 4 new files and the 2 declared files. `git diff 34d46ae -- test/cli/cap008-doctor-qe.test.ts` is empty.
- Red evidence in the engineer note: each new red case run against 34d46ae's src, with its failure (exit 0, wrong code or message, SIGABRT/134, unborn).
- Greps:
  - `git grep -n "subarray(start, i)" -- src/core/book/chain.ts` gives 0;
  - `git grep -nE "catch \{\s*$" -- src/core/book/read.ts`: every lstat catch binds the error and tests ENOENT, except listDir (unchanged, see P);
  - df5818f9's greps still give the same counts (readListedFile 2, appendEntry 2, trigger (a) 4, 65536 in doctor.ts 0, no node:fs in chain, scan or doctor).
- The manual 100,001-entry measurement (T2-A) goes in the PR.

## S. Scores
- Ticket score unchanged: sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2), senior.
- This round on its own:
  - F1 2: 10 files.
  - F2 0: exact files, changes, messages and G/W/T.
  - F3 2: security (NFR-04/NFR-14, no false clean), test integrity (2 declared edits, heap tests).
  - F4 0: same shapes as read.ts, chain.ts and git.ts; the child-process precedent is config-race.test.ts:230.
  - F5 2: core and CLI layers, child processes, real chmod and real git fixtures.
  - F6 2: locate serves readBookFile for config, readHeads, install and the ledger; scan and chain are shared with CAP-009.
  - Sum 8, rule 6: senior. Same adapter, `grugops-software-engineer-senior`.

## P. Pointers and CAP-009 inheritance
- CAP-009 step 2a inherits all of it through scanBook, walkBook and checkChain:
  - an uninspectable entry is FILE_UNTRACKED, blocking by location, so a 0644 core directory blocks writes;
  - a ledgered path whose lstat fails is FILE_MODIFIED;
  - the `cannot be reached (<ERRNO>)` FILE_MISSING class;
  - readBookFile's `unreadable (<errno>)` on an lstat failure other than ENOENT;
  - bounded chain memory;
  - GIT_FAILED for a HEAD that does not resolve to a commit;
  - the gap 3 deadline (R).
  CAP-009's plan should add one step 2a case for a 0644 core directory.
- Security pointer, not routed: read.ts listDir (CAP-015, used by versions.ts `candidates` and `nextNumber`) still drops an entry on any lstat failure, the same pattern as gap 1. Today an uninspectable version file is not counted. The O_EXCL create catches a number collision. Security decides whether to change it, as its own change.
- No board, ticket, queue, ADR or code edit was made, nothing was committed, and claim.js was not run. Next: the Orchestrator dispatches `grugops-software-engineer-senior` for this round. Routing the Architect line (gap 7) and the BA/PM wording (gaps 5, 6 and 7, optional 18) is the Orchestrator's call; none of it blocks the dev round.
