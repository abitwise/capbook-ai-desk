---
id: 20261130T022544Z-security-nfr-decision-2313b288
kind: decision
by: security-nfr
at: 2026-11-30T02:25:44.734Z
verified_by: 
confidence: high
refs:
  - CAP-087
  - NFR-14
supersedes: 
seal: sha256:09f48f3df58958c1358e04a4d4f79e599adf2af2fda5912533e9244d8ae3639a
---

Security/NFR, subtask cap-087-sec, 2026-11-30. CAP-087 on grugops/ticket-to-pr-CAP-087 at b822b09 (engineer 4c9be6f, QE b822b09, base local main ba6a8ac). Rule: ADR-0026 gf-arch53 line B. Inputs: Tech Lead 521e70c8 (review list), engineer 60d2dd10, Orchestrator re-check dbe52ca6, QE 97343bf1. Config: mode lean, security.asvs_level L1, block_on high.

## Result: PASS_WITH_RISKS
No required fix in CAP-087. Every risk below is LOW or INFO and sits outside CAP-087's files (pre-existing at ba6a8ac), except R5, which is a governance question about the QE test file. CAP-087 can go to Ready for UAT. The risks I recommend accepting are for the owner; the Orchestrator applies the owner's delegation to the LOW items.

## Method
- Code read-only with `git diff ba6a8ac..b822b09` and `git show` (open.ts, read.ts errnoOf, main.ts bookGate/resolve, lock.ts, writer.ts onLockedBook, read.ts readBookFile).
- Probes: `git archive` of ba6a8ac and b822b09 into the session scratchpad (sec87/), node_modules symlinked, own vitest config without the dist globalSetup, two small probe files. Every run under `timeout 300` and `node --max-old-space-size=4096`. Modes restored in `finally`; probe trees removed; nothing left running. No full suite run. Nothing committed; no board, ticket or queue edit.

## Tech Lead review list (521e70c8)
1. Fail-closed: PASS. notABook wraps both lstat calls in one try; the catch always returns `refusal(...)`, a non-empty Errors; `undefined` only after both checks pass. notABookEntry: the catch always returns `refusal(...)`. A thrown non-Error or `undefined` goes through errnoOf to `UNKNOWN`, a non-absence (the engineer's deviation makes that stricter than the plan, correctly).
2. Absence set: PASS. `refusal` gives the absence text only for `errno === undefined` (passed only by the two wrong-type returns), `ENOENT` or `ENOTDIR`. errnoOf always returns a string, so a caught error never reaches the `undefined` branch. ELOOP, ENAMETOOLONG, EIO, UNKNOWN get HINT_B, which does not name init (engineer seams plus QE real kernel).
3. NFR-14 message content: PASS. Message = fixed ASCII + errno validated by `^[A-Z][A-Z0-9_]*$` (else UNKNOWN) + `<dir>` last. No err.message, err.path or syscall is read (code inspection; the engineer's seam marker test and QE's shape regex). `<dir>` is escaped at output (see below).
4. H1 order and link refusal: PASS. `.capdesk` lstat first; the ledger lstat runs only after `.capdesk` is a real directory; a symlinked `.capdesk` or ledger is still the absence result (wrong type). No new follow of any path.
5. Both forms same result for the same failed lstat: PASS (one shared builder; QE runs every case through doctor, read and write). The QE INFO on a looping or unsearchable symlinked `.capdesk` (H1 says wrong type, doctor says ELOOP/EACCES) is the gf-arch26 form difference, not a CAP-087 defect: INFO, no action.
6. NFR-10, 0 bytes and no lock on a refusal: PASS. The refusal returns before takeLock in onLockedBook (writer.ts:297 then 301); QE fullSnapshot equal and `.capdesk/lock` absent on every NOT_A_BOOK case, including applyChanges called directly.
7. No dependency, network or clock: PASS. open.ts imports node:fs, node:path and local modules; read.ts imports nothing new; no import cycle (read.ts does not import open.ts).

ASVS L1 items that apply: V1.2.3 (JSON output encoding) PASS, probe below; V2.2.1 (allow-list validation of a value used in output) PASS, errno pattern; V5.3.2 (user-supplied paths) PASS, `--book` is only lstat'ed by the check, nothing is created from it, unchanged by CAP-087. Other L1 items (HTTP, sessions, uploads, auth) do not apply to a local CLI refusal text.

## `<dir>` is the resolved absolute path (QE INFO): INFO, accept, wording fix only
- main.ts:409 sets the book to `path.resolve(io.cwd, --book)` before either check. So `<dir>` holds the caller's cwd for a relative `--book`, normalizes `..` and drops a trailing slash. Probe at b822b09: `--book ./<name>` with cwd `<tmp>` gave `cannot check for a book (EACCES): <tmp>/<name>`.
- Against ADR-0007 gf-arch15 ("untrusted text stays in data slots"): `message` may interpolate the caller's own argument. The resolved path is the caller's own argument joined to the caller's own cwd; no text from a file, a book listing or Node's error is added. Allowed.
- Against NFR-14: no new input, no new path is opened or written, nothing leaves the book root. Not a leak across a trust boundary.
- Against the absence message: `not a book: <dir>` on main prints the same resolved path (QE: 16 byte-identical outputs ba6a8ac vs 4c9be6f). CAP-087 adds no exposure.
- Residual: the absolute path shows the home directory or book location to anyone the owner shows the output to. Same class as CAP-079 (LOW) and its re-rate trigger (text saved into the book, a run record, a report or a log, or sent off the machine) applies equally to both NOT_A_BOOK messages.
- Follow-up: Architect wording fix in ADR-0026 gf-arch53 and the CAP-087 criteria, "today's argv text" -> "today's `<dir>`, the resolved `--book` path". No code change.

## Value escape on `<dir>`: PASS
Probe at b822b09, root at 000 renamed to `<tmp>/x` + LF + `capdesk: OK: forged` + ESC `[31m` + U+202E + `y` + U+0085 + `z` + U+2028 + `w`, doctor in process:
- `--json`: exit 2; stdout is one JSON line plus the final newline; the message carries `\n`, `\u001b`, `‮`, `\u0085`, ` ` as escapes; stderr empty.
- text: exit 2; stdout empty; stderr is exactly two lines, `capdesk: NOT_A_BOOK: cannot check for a book (EACCES): <tmp>/x\x0acapdesk: OK: forged\x1b[31m\u{202e}y\x85z\u{2028}w` and the `  hint:` line. No forged `capdesk:` line, no raw control or bidi character. Matches ADR-0007 gf-arch15 (value escape, line structure) and QE's own test (cap087-qe.test.ts lines 336-356).

## QE G1, root at 0100 leaves `.capdesk/lock`: CONFIRMED on main ba6a8ac, LOW (recommend accept, follow-up ticket)
- Probe on ba6a8ac, applyChanges on a makeBook() book with the root at 0100: result `CONFIG_INVALID`, "the config file cannot be read (EACCES)", and `.capdesk/lock` still present afterwards with `{"host":"test-host","pid":<pid>}`. Variant: `.capdesk` at 0300 (write and search, no read) gives the same CONFIG_INVALID and the same leftover lock.
- Cause (code): takeLock creates the lock with `openSync(<root>/.capdesk/lock, "wx")`, which needs only search and write. releaseLock (lock.ts) unlinks only when `readLock(root) === lock.content`. readLock reads through readBookFile, which requires each component to appear in its parent's listing (`readdirSync`), so it needs the read bit on the root and on `.capdesk`. With that bit missing, readBookFile returns `{ok:false, reason:"unreadable", errno:"EACCES"}` (probed), readLock maps it to `null` ("held, not ours"), and releaseLock leaves the file. The writer's `finally` does call releaseLock (writer.ts:317-318); the release itself declines. The config read fails for the same reason, which is why the write refuses.
- Direction: fail-safe. No write happens without the lock and no lock that is not provably ours is removed (the NFR-14 design of lock.ts). The harm is availability only.
- Recovery (probed): after the mode is restored, a write from another pid on the same host breaks the lock as stale with the `LOCK_BROKEN` warning and succeeds. A write from the same live pid gets `BOOK_LOCKED` until the lock is removed by hand. So a one-shot CLI recovers by itself on the next run; a long-lived in-process caller, a lock whose host differs, or a reused pid does not.
- Preconditions: the owner sets an unusual mode (search without read) on their own book; no other actor can cause it. While the mode stays, every write refuses anyway.
- Severity LOW (availability, owner-caused, self-healing for the CLI). Re-rate to MEDIUM when a long-lived process writes in process (the M2 monitor or an unattended run), because then the leftover lock blocks that process until manual removal.
- Follow-up (BA/PM ticket, needs an Architect line on ADR-0004 step 2): the lock is not taken, or is released, when the root or `.capdesk` cannot be listed. Options for the Architect: (a) before takeLock, list the root and `.capdesk` with the book read and refuse with a named errno if either cannot be listed; (b) let releaseLock remove its own lock through a direct O_NOFOLLOW open of the fixed path when the listing fails, keeping the "only our bytes" check. (a) keeps lock.ts's never-follow rule untouched and is my preference. Test: root 0100 and `.capdesk` 0300, write refuses, no lock left.

## QE G2, INTERNAL_ERROR with Node's message and absolute path (.capdesk 0100, root 0500): LOW, accept, fold into CAP-079
- Same class as CAP-079 (Backlog, LOW, gf-arch33 owner-approved residual): the caller's own book path in Node's errno text on the INTERNAL_ERROR line, the first stack line and `--json` message. Nothing is written beyond what the open refused. Not reached through CAP-087's code.
- Follow-up: BA/PM adds both cases (lock open EACCES with `.capdesk` 0100; the `.x.txt.<pid>.capdesk-tmp` open with the root 0500) to CAP-079's test notes as evidence cases. A separate question for the Architect when CAP-079 is designed: whether these permission faults should be named refusals (errno, exit 2) rather than INTERNAL_ERROR at all.

## QE G3, init into an unsearchable or unreadable directory: LOW, accept, new follow-up ticket
- (a) Directory at 000 or 0100 (empty, or an existing book at 000): INTERNAL_ERROR, exit 1, Node's scandir message, absolute path and a stack. The path part is CAP-079's class.
- (b) Empty directory at 0644 or 0600: GIT_FAILED with the hint "make .git a git repository or remove it", which misnames a permission fault (the NFR-10 "names the fault" theme of CAP-087 itself).
- Nothing is written in any case (QE fullSnapshot). init has no book check by design (ADR-0026), so CAP-087 cannot cover it.
- Follow-up: BA/PM ticket "init names the errno when the target directory cannot be searched or read" (Architect line on init's refusal: code, message `(<ERRNO>)`, hint that does not point at `.git`). The INTERNAL_ERROR text part stays with CAP-079.

## R5, QE's real-kernel tests use describe.skipIf(isRoot): INFO for CAP-087; governance question for the owner
- Mechanics: skipIf(isRoot) skips only when uid is 0. On this host (uid 1000) and on GitHub-hosted ubuntu and macOS runners (user `runner`), nothing is skipped: QE's full run and the Orchestrator's re-check report 0 skipped, and `skip-integrity.js --skip-count 0` reports no findings. The skip count the registry check uses is measured at run time.
- Registry (.grugops/test-skips.md): "No skipped test is allowed", rows only by the owner. A run as root (a container, sudo) would skip these tests, report a non-zero count, and fail the skip registry check with an empty registry. So it is a registry concern only for a root run; it is latent, not live.
- Precedent: 10 merged uses at ba6a8ac (cap008-doctor-qe, cap008-doctor-qe2, doctor-unsearchable x4, doctor x2, config-read, input-file). CAP-087's own criteria prescribe the pattern ("the CAP-008 skipIf(root) pattern"). Under root the chmod cases cannot test anything (root bypasses the mode bits), so skipping is the honest outcome; making them pass would be a fake result.
- Tension: the Tech Lead plan records an Orchestrator ruling "seams and no skips" for the engineer's tests. QE added chmod tests on top. CAP-087's criteria do not depend on them: the engineer's seam tests cover C1, C2 and B under any uid.
- Recommendation: do not hold CAP-087 for this. Ask the owner for one standing ruling, either (a) the owner adds one registry row covering "chmod tests skipped when uid is 0" (category environment, owner, a ticket, an expiry), or (b) the owner states that root runs are unsupported for the gate and the skip check is run as a non-root user only. Until then the gate must not be run as root. No agent adds a registry row.

## Risks
- R1 G1 leftover lock: LOW. Recommend accept for CAP-087; follow-up ticket (BA/PM, Architect ADR-0004 line). Re-rate MEDIUM at the first long-lived in-process writer.
- R2 G2 Node text and path in INTERNAL_ERROR on a write: LOW. Recommend accept; add the cases to CAP-079.
- R3 G3 init on an unsearchable or unreadable directory: LOW. Recommend accept; new BA/PM ticket, INTERNAL_ERROR part with CAP-079.
- R4 `<dir>` resolved absolute path, wording only: INFO. Architect wording fix in gf-arch53 and the criteria.
- R5 skipIf(isRoot) versus an empty skip registry: INFO for CAP-087; owner ruling requested.
Owner of every accepted risk: the human owner (LOW under the Orchestrator's delegation).

## Required fixes
None.

## Board
CAP-087 can move In Security/NFR -> Ready for UAT. I did not edit the board, tickets or queue.
