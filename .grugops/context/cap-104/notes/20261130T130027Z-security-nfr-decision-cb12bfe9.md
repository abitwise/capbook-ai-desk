---
id: 20261130T130027Z-security-nfr-decision-cb12bfe9
kind: decision
by: security-nfr
at: 2026-11-30T13:00:27.229Z
verified_by: 
confidence: high
refs:
  - CAP-104
  - ADR-0004
  - NFR-14
supersedes: 
seal: sha256:9460e6fe770460b5b971a12ac6d47772def438a8bbe148934ce7b8364b117a5c
---

Security/NFR, subtask cap-104-sec. Verdict: **PASS_WITH_RISKS**. No required code fix. CAP-104 may move In Security/NFR -> Ready for UAT. Merge still waits for the owner's sign-off by name on E-1..E-3 (T4, 21debd2). That is a test-integrity gate from the ticket, not a security fix. My view on each line is in (4).

Reviewed read-only: branch `grugops/ticket-to-pr-CAP-104` at cc76770 (base 3b1fe93; fed8273, 5068a36, 21debd2, cc76770). Read the ticket, ADR-0004 gf-arch67 (section items 1 to 7, step 5, Alternatives, Rollback), Architect e35e945b, CAP-097 Security a406d14a (R-S4), TL 8873b9c5, engineer 7169e269 and QE 026bbc43. config: lean, ASVS L1, block_on high, compliance_regime empty. No personal, financial, health or payment data is touched, so there is no Compliance Officer hand-off. Probes ran in a detached worktree at cc76770 under the session scratchpad (`sec104`), with dist built there. Node v26.12.1, git 2.53.0, Linux, non-root. Every command ran under `timeout` with heap 4096. The worktree and the probe books were removed afterwards, and no background process was started.

## (1) R-S4: closed, with the replace-ref caveat in R-104-S1
- `commitBook` (git.ts at cc76770) keeps the first pair's try/catch. After a successful commit, `headMatches` replays the given entries. For each scope path except the ledger it checks the following: a write needs `headBlob` with `bareSha256(bytes) === sha256`; a delete needs `headRecord` to be `absent`. Every other outcome returns `GIT_UNCONFIRMED`: code `GIT_FAILED`, with the pair byte-exact as ADR-0004 item 4 gives it. The check fails closed. It stops at the first mismatch and holds one blob at a time.
- The adopt approval item and the sha live in the same ledger entry. So for adopt, the committed `strategy.md` equals the ledger sha and the approval item, or the write exits 1 (C2, deterministic renameSync seam). This is the ADR-0012 R-S5 precondition.
- Measured, CLI `init` on cc76770 dist, pre-commit hook rewrites `unknowns.yaml` and runs `git add -f`: exit 1, exactly the pair, `data: {}`, no path, sha or hook output in the JSON. HEAD holds the raced bytes. doctor lists `FILE_MODIFIED` and `UNCOMMITTED` at the path.
- Covered by the CAP-104 and QE tests and accepted as evidence: hooks (pre-commit, prepare-commit-msg, commit-msg, post-commit edit, extra commit, amend, branch switch, empty commit), tree or gitlink at a path, unstaged path, earlier-entry scope, odd names, symlinked root, eol, clean filter, 16 MiB through the real writer, real 10 s SIGKILL timeout (10045 ms).

## (2) The check's own attack surface
- **Replace refs: the check can be cloaked. Measured; see R-104-S1.** gitRead sets no `--no-replace-objects` and no `GIT_NO_REPLACE_OBJECTS`, and the CLI entry sets only `GIT_NO_LAZY_FETCH`.
  - The probe: a pre-commit hook hashed the ledgered bytes (L), wrote and staged `raced`, hashed it (R), and ran `git replace R L`. Result: `init` exit 0, `ok: true`.
  - HEAD really holds `raced`, as `git --no-replace-objects cat-file blob HEAD:unknowns.yaml` shows.
  - The check, doctor's `UNCOMMITTED` and the owner's own `git show HEAD:unknowns.yaml` all see the ledgered bytes. doctor listed only `FILE_MODIFIED` (disk). A hook that also restores the disk would leave doctor clean.
  - A push or clone does not carry `refs/replace` by default, so a remote sees `raced`.
- **Replace refs: the hardening, measured on the same probe.**
  - With `GIT_NO_REPLACE_OBJECTS=1` in the CLI process env (code unchanged at cc76770), the same probe gives exit 1 with the pair. This is the same placement as `GIT_NO_LAZY_FETCH` in src/cli/index.ts, and no argv changes.
  - Adding `--no-replace-objects` to gitRead's argv also closes it. But it moves 11 existing tests in 2 files (book and CLI suites: 11 failed / 1893 passed), because the spies parse argv. So it is not a free in-ticket edit.
- **core.fsmonitor: not reached by the check.** Measured: `ls-tree -z --full-tree HEAD -- p` and `cat-file blob <id>`, with an `--work-tree` and a logging fsmonitor configured, made 0 fsmonitor calls. The control, `git status`, made 2. The commit before the check still runs the owner's fsmonitor, hooks and filters. That exposure exists today, and CAP-104 adds nothing to it.
- **include.path FIFO and slow configs.** The first failed or timed-out read ends the check, so a blocking config costs one 10 s kill and then the pair (QE measured 10045 ms). It is not N x 10 s. Reads that each succeed just under 10 s would cost up to 2 x N x ~10 s. That needs a live hostile feeder on a FIFO. The commit before it already has no time limit (gf-arch48), so a hostile hook can hang the write forever today. INFO.
- **Alternates and object directory (GIT_OBJECT_DIRECTORY, objects/info/alternates).** Objects are content-addressed, so these cannot swap the bytes behind an id (reasoned, not probed). Replace refs are the content-substitution route, and grafts only change parents.
- **Filters and attributes** apply to `git add` and the commit, not to `ls-tree` or `cat-file blob` (gitRead refuses `--textconv` and `--filters`). A filtered book gets the pair, loudly (R-104-4). Pre-existing.
- **64 MiB.** The largest ledgered write is 16 MiB (TL measured). A raced blob over 64 MiB fails the read and gives the pair, which is correct. One blob at a time is held, so NFR-15 holds.
- **Who can plant these?** Every route in (2) needs write access to `.git` (hooks, config, refs). An agent with a shell in the book has that: §10.4 "not a sandbox", the unkeyed chain (R2), and the guarded writer refusing `.git` paths only for its own writes. With that access the agent can already amend or rewrite commits outright. So replace refs widen no access, but they do make the after-the-fact check, doctor and the owner's `git show` agree on bytes the commit does not hold. Rated LOW below.

## (3) QE G3 and G4
- **G3 (a ledger-file race exits 0): LOW, by design (item 6), owner architect-design.**
  - Detection is immediate: doctor gives `CHAIN_BROKEN`, and the next write's step 2a refuses with nothing written (QE test). So the gap cannot persist silently past the next command.
  - The real concern is the hint. `CHAIN_BROKEN`'s "restore .capdesk/ledger.jsonl from git" points the owner at HEAD's raced copy. In this case the disk ledger is the true record and was never committed, so following the hint overwrites the true record with the raced one.
  - An actor who can race the ledger can also write the disk ledger directly (R2, unkeyed chain), so this is no new capability. Pre-existing (gf-arch52 hint).
  - Recommended follow-up, not required: extend the post-commit check to HEAD's ledger blob (rule f equality against the bytes the writer appended) with the same pair, or qualify the `CHAIN_BROKEN` hint to compare with `git show HEAD:.capdesk/ledger.jsonl` first.
- **G4 (a global attributesFile filter: init exits 1 after creating the book): LOW, owner architect-design. Accepted as an improvement.**
  - Before CAP-104, init exited 0 into the same broken state (the ledger blob is filtered, so doctor gives `CHAIN_BROKEN`). Now it says so at once.
  - The hint wording ("a file may have changed") is generic, but it names doctor. A re-run gives `BOOK_EXISTS`.
  - No change asked.

## (4) E-1..E-3: my view for the owner's sign-off
Recommend signing all three. Each move is narrow, no assertion is relaxed, and cc76770 re-pins what each one loosens. I checked cap104-qe.test.ts:477-536.
- **E-1** (step2a.test.ts:97, `rec.calls.slice(0, 5)`): this weakens "exactly these 5 timed reads" to "the first 5 are these". cc76770 restores the full pin: exactly the 5 step 2a reads before the commit, then `ls-tree -z <path>` and `cat-file blob <hex id>` per scope path in path order, each 10000 ms, and nothing else.
- **E-2** (step2a.test.ts:131, the matcher narrowed to the ledger ls-tree): the old claim that any ls-tree failure never refuses a write is now false by design. A failed check read must give the pair, as C5 pins. The narrowing states the true claim. cc76770 guards against vacuity: the matcher fires at least once and the write stays ok with n+1 entries.
- **E-3** (cap080-qe.test.ts, a fixture commit after :425; :429 unedited): the stray leaves the commit scope. The 0003 claim (never reuse 0002, never open the stray) is about numbering and is still exercised by the armed lstat fault.
  - Lost coverage: an in-scope recorded path whose lstat fails during `commitBook` (`onDisk` false, so it is not staged, so HEAD lacks it) now gives the pair. Before, it was a silent ok. No test pins exactly that seam. QE's "unstage" case pins the same absent-from-HEAD verdict by another route.
  - Optional (LOW, tech-lead): one new test with the original fixture (no hand commit) that asserts exactly the pair.
- If the owner refuses any line, T4 cannot simply be dropped. With 5068a36 alone, exactly those 4 tests fail (measured by the engineer and QE). Any post-commit read through gitRead moves E-1 and E-2 (TL). A refusal sends the ticket to Blocked for the Tech Lead, per the plan.

## (5) NFR-14 leakage and the error code
- **NFR-14: PASS.** The pair is fixed ASCII with no `file`. `headMatches` returns a boolean. gitRead discards every throw, and the commit's stdio is piped and dropped. My probe JSON on the mismatch held `data: {}` and the fixed pair only. C10 and QE G2 pin no path, no 40/64-hex id, no file bytes and no hook stdout or stderr in JSON and text, with `^[\x20-\x7e]+$`.
- **Reusing GIT_FAILED for a mismatch: LOW/INFO, accepted, owner architect-design.**
  - GIT_FAILED already carries three pairs (commit, `git init`, doctor read). The codes table row is generic, and ADR-0004 item 7 rules out a new code without the owner.
  - The one misleading case: a consumer that branches on the code alone would apply the first pair's recovery ("the next successful write commits them"), which is untrue after a mismatch (R-104-1). The hint text and docs/commands.md:77 tell them apart.
  - A distinct code would be an owner decision, not a fix here.

## L1 checklist (relevant items, evidence above)
- V1.2.5: git runs through an argv array, paths go after `--` with `--literal-pathspecs`, and there is no shell (QE leading-dash and odd-name cases). Pass.
- V2.2.1: the commit is checked against the replayed ledger, and the check fails closed. Pass, with the R-104-S1 caveat.
- V2.3.1: the check runs only after a successful commit, never under autocommit false, and never after a failed commit (C8, C9). Pass.
- V5.2.1: reads are bounded at 64 MiB with one blob held, and the 16 MiB maximum write passes. Pass.
- V5.3.2: paths come from validated ledger entries, and exact path-byte matching is applied to the ls-tree output. Pass.

## NFRs reviewed
- **NFR-03:** PASS, except R-104-S1 and G3.
- **NFR-10:** PASS. Exactly 1 error, exit 1, count +1, the old HEAD is the parent, nothing is reset.
- **NFR-14:** PASS.
- **NFR-15:** PASS.
- **Latency:** +2.7 to 11 ms per small path, measured and never asserted. No target.

## Risks (rated, owners)
- **R-104-S1 (new), LOW, owner architect-design.** Replace refs (`refs/replace/`) cloak a mismatch: exit 0 while HEAD's real blob differs. The same reads fool doctor's `UNCOMMITTED` and the owner's `git show`. Measured as described in (2).
  - Needs write access to `.git`, which already allows rewriting history. Pre-existing in doctor's gitRead (gf-sec1, gf-arch24).
  - Follow-up (BA/PM ticket, after an Architect ruling in ADR-0004): set `GIT_NO_REPLACE_OBJECTS=1` at the CLI entry next to `GIT_NO_LAZY_FETCH` (measured to close it with no argv-pinned test moving), or add `--no-replace-objects` to gitRead (moves 11 tests). In-process callers of the core would need the same.
  - Not a CAP-104 blocker.
- **G3, LOW, by design, owner architect-design.** A ledger-file race exits 0, and the `CHAIN_BROKEN` hint then restores the raced copy. Follow-up as in (3).
- **G4, LOW, owner architect-design.** Accepted (an improvement).
- **R-104-1, R-104-2, R-104-3 (resolved at 16 MiB) and R-104-4:** as recorded in the ticket. Owner architect-design. Accepted.
- **GIT_FAILED reuse, INFO, owner architect-design.** Accepted.
- **Slow-success read DoS, INFO, owner architect-design.** Accepted. The commit path is already unbounded.
- **G5 (macOS NFD or case-folded names), UNKNOWN - verify, owner tech-lead.** Possible false pair. Check it on the CI macOS leg. Same class as doctor `UNCOMMITTED`.
- **E-3 coverage, LOW, owner tech-lead.** Optional pin as described in (4).

## Required fixes
None for code. Before merge: the owner signs E-1, E-2 and E-3 by name. That is the ticket's test-integrity gate. Not run here: the full suite at cc76770 (QE ran it, 5290/5290) and the macOS leg.
