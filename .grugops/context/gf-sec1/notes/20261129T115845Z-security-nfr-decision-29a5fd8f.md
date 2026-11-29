---
id: 20261129T115845Z-security-nfr-decision-29a5fd8f
kind: decision
by: security-nfr
at: 2026-11-29T11:58:45.748Z
verified_by: 
confidence: high
refs:
  - CAP-065
  - CAP-008
  - CAP-010
  - CAP-007
supersedes: 
seal: sha256:acc1c19193b7e50dd7999921075d8ab6a5866c508958c429b067544fd195a945
---

Security/NFR gf-sec1, 2026-11-29: how wide the S1 deadline trigger is (CAP-065 trigger 4, T4). This answers BA/PM gf-plan26 decision 3 (note 20261129T113710Z-ba-pm-decision-c71852b6, "For the Orchestrator" item 3). It clarifies my own S1 clause in the CAP-007 delta check (context `cap-007`, note 20261129T112757Z-security-nfr-decision-0d856c4a, S1 "Deadline" item 3). The accepted risk does not change: S1 stays LOW, the risk owner is the owner, and triggers 1 to 3 stay as written.

Inputs read: CAP-065.md; CAP-008.md with the cap-008 notes (Tech Lead gf-tl6 20261129T000235Z-tech-lead-decision-6bcd448b and the amendment cap-008-tl7 20261129T111336Z-tech-lead-decision-a57b64bb); CAP-010.md with the cap-010 notes; ADR-0004 (gf-arch21 item 2, gf-arch24 items 2 and 3e); gf-arch31 and gf-arch33 (the Architect's pointer in gf-arch33 says the same control: the command maps fs errors to a coded problem with the path in `file`). Code read with git show only: grugops/ticket-to-pr-CAP-007 at a2211f7 (src/cli/main.ts run/readThrown/internal, src/core/book/paths.ts, src/core/book/git.ts); grugops/ticket-to-pr-CAP-015 at 28371f6 (src/core/book/read.ts, src/core/book/versions.ts). I did not touch a CAP-015 file.

## Ruling in short
- **CAP-008 (doctor): MATCHES as planned.** It has one uncontained site: the per-path git read for UNCOMMITTED. It can clear the match without CAP-065 if the Tech Lead plan contains that site (see "What clears CAP-008"). Otherwise CAP-065 must be Done before CAP-008 is pulled.
- **CAP-010 (stored-version read): DOES NOT MATCH**, on one condition: the read keeps the CAP-015 constraints (see "Why CAP-010 does not match"). The open gf-plan26 line in CAP-010.md can be closed as "no match". CAP-066 (S2) stays a hard prerequisite of CAP-010. This ruling does not change that.
- **A path from the ledger or install.json is book text,** even when the writer wrote it.
- **Yes, the LF reaches run()'s stack output.** The ADR-0004 spelling rule allows LF, and run() writes `err.stack` through the document pass only.

## 1. Is a ledger or install.json path "book text"? Yes
- The "caller's own text" class that kept S1 LOW holds only the caller's argv and working directory. A book file is not in it.
- doctor reads the ledger because the ledger may have been changed out of band. ADR-0004 gf-arch24 item 3e names the case: "A forged entry with a recomputed hash". The chain is a SHA-256 chain, not a signature. An appended entry with a recomputed hash passes rules a to e. Rule f only protects the committed prefix.
- Who can put such an entry in place: a pull or clone from a remote, an agent with file access in the book (agents draft in the book directory and read web text), or a hand edit. install.json is a book file in the same class.
- Even a genuine writer entry is no cleaner. The writer does not clean the text: `spellingFault` passes LF. So a path the writer recorded carries whatever the upstream command gave it, and later commands take paths from import data and agent text. Passing through the writer does not change where the text came from.

## 2. Can a CAP-008 or CAP-010 path reach run()'s stack with a line break? Yes for CAP-008, no for CAP-010
- **The spelling rule allows LF.** ADR-0004 gf-arch24 item 3e (the writer's rules, gf-arch21 item 2) refuses: empty, absolute, backslash or NUL, an empty, `.` or `..` segment, `.git` in any case, and reserved paths. It also requires well-formed Unicode. `spellingFault` at a2211f7 refuses only `\` and NUL among characters. LF, CR and U+202E pass.
- **The ledger carries it.** A ledger line cannot hold a raw LF, because the line is split at LF. But its canonical JSON holds the `\n` escape, so the parsed `files[].path` holds a real LF and passes rules 3b to 3e.
- **run() keeps it.** At a2211f7, `readThrown` takes `String(err.stack)` raw. `run()` sets `stderr = stack + "\n"` before the problem lines and applies only `escapeDocument`, which keeps LF. This happens in text mode and with `--json`.
- **Two ways the path gets into a thrown message:**
  1. Node fs errors put the path raw in the message (S1 reproduction, ENOTDIR and EACCES).
  2. `execFileSync` errors put the full argv and the child's stderr raw in the message. Verified here on Node v26.12.1: `execFileSync("git", [..., "ls-tree", "HEAD", "--", "a" + LF + "capdesk: OK: forged"])` against a missing repository throws. Its stack line 1 is `Error: Command failed: git ... -- a`, line 2 is `capdesk: OK: forged`, and line 3 is git's raw `fatal: ...` line. Line 2 is a bare forged line once it goes through run().

## 3. CAP-008, site by site (plan gf-tl6 plus cap-008-tl7)
- **Contained:**
  - The book read, the walk and the hash go through CAP-015's read.ts.
  - At 28371f6, read.ts catches every throw from readdirSync, lstatSync, openSync, fstatSync and readSync. It returns fixed reasons with an ASCII-checked errno.
  - Its one throw, `components()`, is a TypeError with fixed text and no path in it.
  - The plan widens read.ts (raw names, hashBookFile, walkBook) under the same rule: "No path or err.message in any text."
  - install.json listed paths are spelling-checked, matched in the listing and read only through readBookFile. The plan puts them in no git argv.
  - So the install.json half of the literal match is contained.
- **Contained by plan:**
  - checkChain "never throws": JSON.parse and canonicalJson run inside try.
  - headState maps a git failure to `{state: "failed"}`, which gives GIT_FAILED with fixed text.
- **NOT contained (the match):**
  - T4 `headBlob(root, path)` runs `ls-tree` then `cat-file` for each ledgered path. T6 calls it for UNCOMMITTED ("per ledgered path whose replayed state is not HEAD's blob content").
  - The ledger path is in git's argv. The plan itself notes that "a path may hold LF".
  - The plan says what headBlob returns ("bytes or null when HEAD lacks the path"). It does not say what happens when git fails in that call: a corrupt object, a lock, a git crash, or a signal.
  - The existing runner `git()` lets the execFileSync throw escape. If headBlob does the same, a forged ledger entry with path `x` + LF + `capdesk: OK: forged` puts a bare `capdesk: OK: forged` line on stderr, followed by git's raw stderr.
  - The plan's line "No git output is ever put in a message" does not cover this, because run() writes the stack itself and not a message.
  - `gitRead`'s refusal throw (a subcommand outside the allowed list) is in the same class unless its text is fixed.

## 4. What clears CAP-008 (Tech Lead plan amendment; this is not a new finding)
Each of the following, or CAP-065 Done first:
- a. Every `gitRead` or `headBlob` call whose argv holds a ledger-derived path catches every throw. It turns the throw into the plan's GIT_FAILED with fixed text (or the `failed` branch) and never rethrows. No `err.message`, child stderr or argv text goes into any problem field, `data`, or a new thrown value.
- b. `gitRead`'s refusal throw for a subcommand outside the allowed list uses fixed text with no argv in it.
- c. A unit test through the `run` recorder seam. A stub throws an `Error` whose message is Node's form: `Command failed: git ... -- ` + `a` + LF + `capdesk: OK: forged` + LF + `fatal: x`. The ledgered path is `a` + LF + `capdesk: OK: forged`. Then, through run() with a probe or the doctor spec, in text mode:
  - exit 1;
  - exactly 1 GIT_FAILED `capdesk:` line;
  - no stderr line starts with `capdesk: OK: forged` or `fatal:`;
  - with `--json`, stderr has 0 `capdesk:` lines.
- d. A CLI test on the built dist: a forged entry (valid canonical JSON, recomputed hash) with that path, the file absent. doctor prints the finding with `file` value-escaped (`\x0a`). There is exactly 1 `capdesk:` line per finding, and `--json` carries the raw path.
Security/NFR checks a to d at the CAP-008 review. If the Tech Lead plan takes them, CAP-008 has no CAP-065 dependency. If it does not, CAP-065 is a hard prerequisite and S1 re-rates to MEDIUM at CAP-008.

## 5. Why CAP-010 does not match (condition)
- Head id: `readHeads` accepts a head only if it matches `FULL_ID = /^sha256:[0-9a-f]{64}$/`. `readVersion` throws a TypeError with fixed text on any other id, before any fs call.
- File name: taken from the `policy/` listing and kept only if it matches `VERSION_NAME = /^([0-9]{4,})-([0-9a-f]{16})\.yaml$/`. A JavaScript `$` without the `m` flag does not match before a trailing LF. Verified: a name with `.yaml` + LF, and one with `.yaml` + LF + `capdesk: x`, both test false. So every segment that reaches an fs call is `policy` plus ASCII digits, hex, `-` and `.yaml`. No control character can be in it.
- The read goes through read.ts (contained).
- `policy set` writes `policy/<NNNN>-<id16>.yaml`. NNNN comes from `nextNumber` (BigInt digits) and id16 from the computed hash. So the writer's `diskFault`, which rethrows non-ENOENT lstat errors with the path, sees ASCII only.
- `<file>` is the caller's argv, read through readInputFile, so it is the caller's own text. instruments.yaml is a fixed path.
- **Condition:** if CAP-010 lands before CAP-015 and builds the read itself, it keeps all three constraints: FULL_ID checked before the path is built, the anchored name pattern with no `m` flag, and the read through read.ts. Otherwise it matches.
- Pointer only (I did not review CAP-015): the same reasoning covers CAP-015's own `readVersion` at 28371f6.

## 6. Trigger wording to keep (replaces CAP-065 trigger 4 and T4, and S1 deadline item 3; BA/PM applies it)
**Trigger 4 (S1):** the first change in which a path, or a segment of one, taken from book content, import data, or agent- or role-supplied text is passed to a `node:fs` or `node:child_process` call whose throw is not contained.
- Book content includes any book file, the ledger, `.capdesk/install.json`, git output, and a directory entry name.
- A `node:child_process` call includes git, with the path in argv.
- **Contained** means: every throw from that call is caught in the module that makes the call. It is turned into a result or a coded problem with fixed message text: an ASCII errno is allowed, and the path goes only in `file`. No thrown value, `err.message` or child stderr derived from the call travels on toward `run()`.
- A segment is not "taken from" such text when it is first checked against a fixed ASCII pattern that admits no control character. Examples: `FULL_ID` and `VERSION_NAME` at CAP-015 28371f6.
- From the first match, S1 is MEDIUM.
- My earlier examples stay as examples that match unless contained: `runs/<id>/proposals/<name>`, `artifact submit`, the CAP-017 imports.

**Tech Lead check at Workflow 04 step 2:**
1. List every planned `node:fs` or `node:child_process` call site on the ticket's branch: `git grep -nE "from \"node:(fs|child_process)\"" -- src`, then each call in the touched modules.
2. For each call, record in the plan note whether any path or argv segment comes from the sources above and is not reduced to a fixed ASCII pattern first.
3. For each such call, record whether it is contained.
4. Any call that is not contained is a match: CAP-065 becomes a hard prerequisite.
5. Each contained call needs a test. Inject a throw whose message holds `a` + LF + `capdesk: OK: forged` (an io or run seam, or a real fs failure). Assert, in text mode, that no stderr line starts with `capdesk: OK: forged` and that the number of `capdesk:` lines equals the number of real problems. Assert, with `--json`, 0 `capdesk:` lines on stderr.
6. When the answer is unclear, record a literal match and ask Security/NFR before the pull (gf-plan26 rule unchanged).

## Not done / unverified
- CAP-008 has no code yet. This ruling is against its plan, and Security/NFR re-checks it at the CAP-008 review.
- No tests were run for this ruling. Probes run here, in the scratchpad only: the anchoring of the two regexes, and the stack of an execFileSync error (Node v26.12.1, Linux). macOS: UNKNOWN - verify (not expected to differ).
- I did not edit the board, tickets, queue, ADRs or code. Nothing was committed, and claim.js was not run.
- Next:
  - BA/PM rewords CAP-065 trigger 4 and T4 to section 6. It closes the CAP-010 open line as "no match" and records the CAP-008 match with the section 4 exit.
  - The Orchestrator routes section 4 to the CAP-008 Tech Lead as a plan amendment.
