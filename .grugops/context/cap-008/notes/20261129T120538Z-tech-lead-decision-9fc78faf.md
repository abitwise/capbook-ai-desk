---
id: 20261129T120538Z-tech-lead-decision-9fc78faf
kind: decision
by: tech-lead
at: 2026-11-29T12:05:38.821Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - CAP-065
  - CAP-066
  - CAP-067
  - CAP-007
  - CAP-015
  - CAP-010
  - NFR-14
  - ADR-0004
  - 20261129T115845Z-security-nfr-decision-29a5fd8f
  - 20261129T000235Z-tech-lead-decision-6bcd448b
  - 20261129T111336Z-tech-lead-decision-a57b64bb
  - 20261129T114511Z-architect-design-decision-baee9f49
  - memory-bank/plans/tickets/CAP-008.md
supersedes: 
seal: sha256:316de21376788b9c0687f872f17b073a93e390fc898efe1fe2a9668e1420f87a
---

Tech Lead plan amendment, CAP-008 `doctor` (Workflow 04 step 2), subtask cap-008-tl8, 2026-11-29. This note amends plan gf-tl6 (note 20261129T000235Z-tech-lead-decision-6bcd448b) and amendment cap-008-tl7 (note 20261129T111336Z-tech-lead-decision-a57b64bb). It replaces neither: every part of them that is not named below stands. It takes Security/NFR gf-sec1 section 4 (note 20261129T115845Z-security-nfr-decision-29a5fd8f) into the plan, so CAP-008 clears the S1 trigger 4 match without waiting for CAP-065.

Result: dispatchable, NO split. Level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10 (F1 2, F2 1, F3 2, F4 1, F5 2, F6 2), confirmed: the same sum and level as before. Rule 6 (8-12) gives senior; rule 7 (F3 = 2) agrees.

Sources read:
- `note.js read cap-008` (8 current) and `note.js read gf-sec1` (2 current: Security 29a5fd8f, Orchestrator 73e697ba).
- gf-plan26 (BA/PM c71852b6, Orchestrator 39575950); gf-arch32 (Architect baee9f49); gf-plan28 Orchestrator 17afb864; gf-plan29 BA/PM 538c9b05; cap-015 notes c885de0b and ad378b2f (the NO_CHANGE residual).
- Tickets: CAP-008.md (Dependencies, Tech Lead plan), CAP-066.md and CAP-067.md (read only). I did not open CAP-065.md or CAP-069.md.
- Code, with git show and git grep only: grugops/ticket-to-pr-CAP-007 at a2211f7 (src/core/book/git.ts, paths.ts, open.ts, config.ts; src/cli/main.ts run, readThrown, problemLine; src/cli/commands.ts CommandSpec, Registry); grugops/ticket-to-pr-CAP-015 at 28371f6 (src/core/book/read.ts). Neither commit is on main (afbe11c).
- Probes in the scratchpad only (Node v26.12.1, Linux): execFileSync with the default maxBuffer throws `spawnSync cat ENOBUFS` on 2000000 bytes of output, and works with maxBuffer 67108864. A git failure with a path holding LF gives the stack `Error: Command failed: git ... -- a`, then `capdesk: OK: forged`, then git's raw `fatal: ...` line. That reproduces Security's section 2 result.

## A. What changes (Security section 4, a to d)

T4, src/core/book/git.ts (new exports only; the existing runner, commitBook, gitInit and hasHistory are unchanged):
- a. Containment in git.ts, the module that makes the call (section 6 "contained"):
  - `gitRead(root, args, run?)` never throws for a git failure. It returns `{ok: true, bytes: Buffer}` or `{ok: false}`. Every throw from `run` is caught: an Error, a thrown string, an Error whose `message` or `stack` getter throws, ENOBUFS, a signal, and a non-zero exit. Nothing is rethrown, and nothing from the throw is kept: no `err.message`, `err.stderr`, `err.stdout`, argv or errno text goes into a result, problem, `data` or new thrown value.
  - `headState(root)` returns `{state: "failed" | "unborn" | "commit"}` and never throws.
  - `headBlob(root, path)` returns `{state: "blob", bytes} | {state: "absent"} | {state: "other"} | {state: "failed"}` and never throws. `other` means HEAD holds a tree or a gitlink at that path. doctor treats `other` as "not HEAD's blob content", so it gives UNCOMMITTED, not GIT_FAILED. Without this, `cat-file blob <tree id>` fails and gives a false GIT_FAILED.
  - The ls-tree call is `ls-tree -z --full-tree HEAD -- <path>`, through the existing flags. headBlob parses the NUL-terminated record and keeps it only when the record's path bytes equal `Buffer.from(path)`. Otherwise the path is `absent`.
  - The blob id parsed from the ls-tree output is git output, so it is book content (section 6). It reaches the `cat-file blob` argv only after it matches `/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/` and the type field equals `blob`. That puts it under the section 6 fixed-ASCII-pattern exception. If it does not match, the result is `failed`, and no cat-file runs.
  - Set `maxBuffer` explicitly on the cat-file call, to 67108864. The default 1 MiB turns any committed ledgered file over 1 MiB into a false GIT_FAILED (probe above). A blob over the limit gives `failed`, with the same fixed text.
- b. The refusal: gitRead throws `TypeError("gitRead: git subcommand not allowed")` for any subcommand outside `rev-parse`, `cat-file` (without `--textconv` or `--filters`) and `ls-tree`. It throws before `run` is called. The text is fixed and holds no argv. This is a programming error and the only throw left in the new git.ts code.

T6, src/core/book/doctor.ts:
- doctor maps a `failed` result to GIT_FAILED with the ruled fixed message and hint (gf-tl6 names). It never builds a problem from git output.
- Exactly one GIT_FAILED per run. headState `failed`, or headBlob(LEDGER_FILE) `failed`, gives GIT_FAILED, headBytes null, no rule f and no UNCOMMITTED (as in gf-tl6). The first `failed` from a per-path headBlob gives GIT_FAILED and ends the UNCOMMITTED pass. UNCOMMITTED findings already found in that pass are dropped, so the result does not depend on the order of the paths. The other findings stay. Exit 1 (exitCodeFor; GIT_FAILED wins).
- Signature: `doctor(root, seams?: {gitRun?, io?})`. `gitRun` goes to every gitRead call, and `io` goes to scanBook and read.ts (the T1 seam). doctorCommand.run calls `doctor(book)` with no seams. Tests build a registry entry `{...doctorCommand, run}` that passes stubs, and give it to `run(argv, io, registry)`. run() takes a registry at a2211f7, so this needs no new CLI code.

T1, src/core/book/read.ts: already contained (see the call list). The plan makes three things explicit:
- the Buffer-encoded readdir in locate, listDir and walkBook stays inside the same try;
- hashBookFile's read loop uses the opener's try, finally and close, as readBookFile does;
- every injected `io` function is called inside those try blocks.

## B. Call list (section 6 Tech Lead check, steps 1 to 4)

Step 1 ran: `git grep -nE "from \"node:(fs|child_process)\"" <commit> -- src`. At a2211f7 it gives 11 lines. At 28371f6 it gives 12, because read.ts is added. CAP-008 adds no new importing module: chain.ts, scan.ts and doctor.ts import neither node:fs nor node:child_process. They reach the disk and git only through read.ts and git.ts.

Source tags: L = ledger path; I = install.json or a path it lists; D = directory-entry name; G = git output; B = other book-file text; C = caller argv or cwd, or a fixed constant (not a section 6 source).

read.ts (CAP-015 module, extended by T1):
1. locate: readdirSync(dir), Buffer encoding after T1. L, I, D, C. Contained: the catch returns missing or unreadable with an ASCII-checked errno (28371f6).
2. locate: lstatSync(join(dir, part)). L, I, D, C. Contained: the catch returns missing.
3. listDir: readdirSync. D, C. Contained: unreadable plus errno.
4. listDir: per-entry lstatSync. D. Contained: a failing entry is dropped as a concurrent delete.
5. The opener: openSync with O_RDONLY|O_NONBLOCK|O_NOFOLLOW (readBookFile, and hashBookFile from T1). L, I, D, C. Contained: ENOENT gives missing, ELOOP gives not-regular, anything else gives unreadable plus errno.
6. The opener: fstatSync. Same tags. Contained: inside the try.
7. readSync loop in readBookFile and (T1) hashBookFile. Same tags. Contained: inside the try. T1 keeps hashBookFile in the same shape.
8. closeSync. Same tags. Contained: the catch swallows it.
9. walkBook (T1): readdir and lstat with Buffer paths. D. Contained by plan: an unlistable directory is yielded with `errno`, and an lstat failure drops the entry. No throw leaves walkBook.
- Not an fs call: `components()` throws a TypeError with fixed text and no path. Security rated it contained. Doctor passes only spellingFault-clean paths, so it does not reach this throw.

git.ts (T4):
10. gitRead to `run` (execFileSync) for `ls-tree`, from headBlob(path). L (and the LEDGER_FILE constant). This was NOT contained in gf-tl6; it was the match. It is now contained by A.a.
11. gitRead to `run` for `cat-file blob <id>`. G. The argv was unchecked in gf-tl6. It is now reduced to the fixed hex pattern first, and the call is contained by A.a.
12. gitRead to `run` for `rev-parse`, from headState. C (fixed argv). Not a source, but contained by A.a all the same, and tested.
- The refusal throw: fixed text (A.b).
- Existing, unchanged and never called by doctor: git(), succeeds, committedCount, identityArgs, inIndex, inHead, commitBook, gitInit, hasHistory, and onDisk's lstatSync. commitBook puts ledger paths in argv, but it catches every throw and returns GIT_FAILED with fixed text (CAP-007 code). It is contained and not touched.

config.ts (T5):
13. loadConfig at the base reads with lstatSync and readFileSync, plus CAP-066's bounded read once that merges. C (the caller's root plus CONFIG_FILE). Not a source: the non-ENOENT rethrow carries the root only. T5 replaces these calls with readBookFile(root, CONFIG_FILE, {limit: 65536}). The read is then contained by calls 1 to 8 (R3: unreadable gives CONFIG_INVALID with the errno). After T5, config.ts imports no node:fs.

open.ts (T7):
14. notABookEntry: lstatSync(join(dir, LEDGER_FILE)). C. Contained: the catch gives NOT_A_BOOK. notABook is unchanged.

Not called by doctor, scan or chain (review grep, see D):
- paths.ts diskFault (rethrows a non-ENOENT lstat error with the path) and pathProblems (realpathSync). T2 exports spellingFault only, which is pure.
- ledger.ts readLedger and appendEntry. chain.ts uses the pure GENESIS_PREV and bareSha256.
- lock.ts, writer.ts, init.ts, input-file.ts and versions.ts. Doctor imports only constants and the guard hint string from them.
- The existing readFileSync of package.json in cli/commands.ts (a fixed URL). doctorCommand adds no fs call, and the bookGate `diagnoses` branch calls only notABookEntry.

Summary: 14 planned call sites. 12 take section 6 source text (calls 1 to 11; call 9 is planned). Calls 12 to 14 take caller or fixed text only. All 14 are contained after this amendment. Call 10 was the match, and call 11 had unchecked git output in its argv; A.a closes both. No uncontained call is left, so CAP-065 is not a prerequisite of CAP-008.

## C. Tests (Security c and d, and section 6 step 5 for each contained call)

test/core/book/git-read.test.ts (adds to gf-tl6 T4):
- Given a stub `run` that throws `new Error("Command failed: git ... -- a" + LF + "capdesk: OK: forged" + LF + "fatal: x")` for ls-tree, then for cat-file, then for rev-parse, when headBlob or headState runs, then each returns `failed` without throwing, and JSON.stringify of the result holds neither `forged` nor `fatal`.
- Given stubs that throw a string, an Error whose `message` getter throws, and an Error with `code: "ENOBUFS"`, then each returns `failed`.
- Given args `["status", "a" + LF + "capdesk: OK: forged"]`, when gitRead runs, then it throws a TypeError whose message is exactly the fixed text, holds no `forged`, and the stub was not called.
- Given a stub ls-tree record whose id is `../x` or holds LF, then `failed`, and the recorder shows no cat-file call. Given a record of type tree for the path, then `other`, with no cat-file call. Given a record whose path differs from the one asked for, then `absent`.
- Given a book with a committed ledgered file of 2 MiB (written through the CAP-007 test write path), when doctor runs with real git, then there is no UNCOMMITTED and no GIT_FAILED (maxBuffer).

test/cli/doctor-seam.test.ts (NEW; in-process run() with a registry entry carrying stubs):
- Given a book whose ledger has a forged last entry: valid canonical JSON, a recomputed hash, path `a` + LF + `capdesk: OK: forged`, the file absent, not committed. Given also a stub gitRun that throws Security's message on the ls-tree whose argv holds that path, and that runs real git for every other call. When `doctor` runs in text mode, then:
  - exit 1;
  - exactly one stderr line starts with `capdesk: GIT_FAILED:`;
  - no stderr line starts with `capdesk: OK: forged` or `fatal:`;
  - the number of `capdesk:` lines equals `errors.length` from the `--json` run of the same case.
  With `--json`: 0 `capdesk:` lines on stderr, stdout parses, `errors[]` holds exactly 1 GIT_FAILED with the fixed message, and no `message`, `hint` or `data` value holds `forged` or `fatal`.
- The same assertions, table-driven, for the failure injected at cat-file (a committed ledgered path), at rev-parse, and at headBlob(LEDGER_FILE).
- The same line assertions for an `io` stub that throws `Object.assign(new Error("x" + LF + "capdesk: OK: forged"), {code: "EACCES"})`, in turn from lstat, readdir, open, fstat and read. Each gives exit 2, no GIT_FAILED, and the finding the item 2 table gives, with `(EACCES)` in the message. A `code` of `"E" + LF + "X"` gives `(UNKNOWN)`.

test/cli/doctor.test.ts (dist, real fs and git; Security d and a real fs failure):
- Given the forged entry above with real git, when `capdesk doctor` runs, then every finding naming that path prints `file: a\x0acapdesk: OK: forged` (the ADR-0007 value escape). There is exactly one `capdesk:` line per finding, counted against the `--json` `errors.length`. No line starts with `capdesk: OK: forged`. `--json` carries the raw path, LF included, in `file`.
- Linux only, skipped as root (the existing platform skip): given a directory named `p` + LF + `capdesk: OK: forged` at mode 000, and a forged ledger entry for `p` + LF + `capdesk: OK: forged/f`, when doctor runs, then the same line assertions hold for both findings: the walk's unlistable-directory finding and the ledgered path's finding.

test/core/book/read-walk.test.ts (adds to tl7):
- Given an `io` whose lstat, readdir, open, fstat, read or close throws an Error whose message holds `a` + LF + `capdesk: OK: forged`, with code `EACCES`, then listDir, readBookFile and hashBookFile return unreadable with errno `EACCES` (close: the result stands). walkBook yields the directory with `errno`, and nothing is thrown. JSON.stringify of each result holds no `forged`.
- Limit (see E): `limit` bytes give ok; `limit + 1` bytes give `too-large`; and the io recorder shows at most `limit + 1` bytes read.

## D. Review checks for Security/NFR at the CAP-008 review (no new tool)
- `git grep -nE "from \"node:(fs|child_process)\"" -- src` lists the base's files only, with no chain.ts, scan.ts or doctor.ts.
- `git grep -nE "\.message|\.stderr|\.stdout|\.stack" -- src/core/book/git.ts src/core/book/read.ts src/core/book/doctor.ts src/core/book/scan.ts src/core/book/chain.ts` finds no line that copies thrown text into output. The engineer lists each hit in the PR.
- `git grep -nE "pathProblems|diskFault|realpathSync" -- src/core/book/doctor.ts src/core/book/scan.ts src/core/book/chain.ts` gives 0 lines.

## E. CAP-066 first, and the config read bound (found in this pass)
- CAP-066 merges before CAP-008 is pulled (hard prerequisite; ticket Dependencies, gf-plan26). After CAP-066, loadConfig reads at most 65536 bytes (gf-arch32 Q3). T5 moves loadConfig onto readBookFile, so it must keep that bound, and CAP-066's tests must stay unedited and green (CAP-066 check (c)).
- readBookFile has no bound at 28371f6. CAP-067 adds one in the form "reads at most bound + 1 bytes and returns a too-large result"; gf-arch32 leaves the shape to the Tech Lead. The shape, set here: `readBookFile(root, rel, opts?: {limit?: number; io?: BookIo})` returns a new reason, `too-large`. This replaces tl7's "optional trailing io argument" for readBookFile; listDir takes the same `opts` with `io` only. Whichever of CAP-008 and CAP-067 lands first builds `limit`, and the other reuses it.
- T5 maps `too-large` to CAP-066's CONFIG_INVALID, `the config file is larger than 65536 bytes`.
- doctor reads the ledger without a limit and hashes ledgered files by streaming (gf-arch32: both unbounded).
- Pointer, non-blocking, UNKNOWN - verify: gf-arch32 sets no bound for `.capdesk/install.json`. Doctor reads it whole. The Architect may rule one; until then T6 passes no limit.

## F. Earlier items kept
- Criterion 28 lock handling: exactly as in tl7 A (walkBook `listOnly`, the FILE_UNTRACKED lock hint, `blocking: true`, the four hint classes, and the tests).
- Start rule. Default: pull when CAP-007, CAP-066 and CAP-015 are all on main, and branch `grugops/ticket-to-pr-CAP-008` from main.
  - Early start (tl7 C.3 b) stays, with one more condition: CAP-066 must be on main first. Stack on the CAP-015 head after cap-007-r5 has committed.
  - Never stack on CAP-007 alone. The PR opens only after the rebase on main.
- Merge order: CAP-007; then CAP-066 and CAP-015 (in either order); then CAP-008, CAP-009 and CAP-010.
- CAP-065: not a prerequisite, as long as section 4 holds. If the engineer cannot meet A.a, A.b or the C tests, the ticket goes to Blocked (Workflow 04 step 14). CAP-065 then becomes a hard prerequisite, and S1 is MEDIUM at CAP-008 (gf-sec1 section 4). Security/NFR checks a to d at the review.
- Dropped (nobody asked, not this ticket): the `{ ...NO_CHANGE }` copy. That is CAP-010's item (cap-015 tl9 residual, note c885de0b), and doctor never calls the writer. Also dropped: any change to run() or readThrown (CAP-065), and labelled refusal lines (CAP-065 G3).

## G. Scope, floor and the test map: changes only
- Scope: 21 files, up from 20. The new file is test/cli/doctor-seam.test.ts. Files under src are still 10: git.ts, read.ts and doctor.ts gain the items above, and no new module is added.
- Floor additions:
  - Every node:fs or node:child_process call whose path or argv holds section 6 source text is contained in its own module.
  - No thrown value, `err.message`, child stdout or stderr, or argv text reaches a problem, `data` or a thrown value.
  - The gitRead refusal uses fixed text.
  - git output reaches an argv only after a fixed hex pattern.
  - Doctor emits exactly one GIT_FAILED.
- Criterion map, added: no new criterion. The S1 trigger 4 containment is tested in git-read.test.ts, doctor-seam.test.ts, doctor.test.ts (forged entry, mode-000 LF directory) and read-walk.test.ts. BA/PM may fold Security c and d into a criterion. That is not needed for the pull.

## Scores (re-checked)
- F1 files touched = 2: 21 files (10 src, 1 docs, 10 test and helper).
- F2 spec completeness = 1: the files, the functions, the result shapes (gitRead, headState, headBlob, readBookFile opts), the fixed texts and the G/W/T are named. Open: the exact hint words (the engineer pins them in docs) and readings R3 to R5 (low).
- F3 risk surface = 2. Tags: security (NFR-14 and S1 trigger 4: forged ledger paths in git argv and fs paths, contained); test integrity (recorders, stubs, CAP-007 and CAP-015 tests byte-unchanged); concurrency; config (the bounded config read); public interface.
- F4 novelty = 1. Precedents: commitBook (catch every throw, GIT_FAILED with fixed text), read.ts (fixed reasons, ASCII errno), input-file.ts (bounded read). This is a new mix, with no new dependency.
- F5 test burden = 2: core and CLI layers, in-process stub runs, dist runs with real git and real fs failures, FIFOs, and a new snapshot helper.
- F6 blast radius = 2: read.ts (shared with CAP-015, CAP-067, CAP-009 and CAP-010) gains `opts` and `too-large`; scan.ts is the shared CAP-009 contract.
- Sum 10. Rule 6 gives senior; rule 7 agrees. Unchanged.

## Board and ACTIONS
- CAP-008 stays in Ready for Dev.
- No board, queue, code, ADR or other ticket was edited, and nothing was committed. claim.js was not run. The only ticket edit is the `## Tech Lead plan` pointer in CAP-008.md.
- ACTION BA/PM (gf-plan31, already queued): the CAP-008 Dependencies line "Open, UNKNOWN - verify with Security/NFR" (the S1 trigger 4 match) is now answered. It matches, and the way out is taken in this plan. Record it there; I did not edit it.
- ACTION Orchestrator: CAP-067 and CAP-008 both touch readBookFile's bound. The one-writer rule in E applies, and the second to land rebases.
- ACTION Architect (low, non-blocking): the install.json read bound (E pointer).
