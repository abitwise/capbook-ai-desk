---
id: 20261129T223248Z-architect-design-decision-23d9a205
kind: decision
by: architect-design
at: 2026-11-29T22:32:48.893Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
  - NFR-14
supersedes: 
seal: sha256:344711c8ba01e013b1d2f33cd6b6dc0106cb96a0760f1de2f270ec10078b30bc
---

Architect/Design, subtask gf-arch48. Fix direction for CAP-008 Security/NFR S-1 (MEDIUM) and S-2 (LOW) (context `cap-008`, note 20261129T211226Z-security-nfr-decision-316927bd), ruled FIX by the Orchestrator (note 20261129T211341Z-orchestrator-decision-5db0f63f). Code read: grugops/ticket-to-pr-CAP-008 at 6547ace (src/core/book/git.ts gitRead, headState, headBlob; doctor.ts; src/cli/index.ts). ADR-0004 is amended with lines marked "(gf-arch48)" (uncommitted on the planning branch; the Orchestrator commits). This resumes a run that died before publishing; its uncommitted ADR edit was checked against fresh measurements and kept with corrections (listed at the end).

## Decision
- S-1: option (c). The CLI entry `src/cli/index.ts` sets `process.env.GIT_NO_LAZY_FETCH = "1"` once, before `run`. Every git child inherits it. `src/core` is unchanged for S-1 and reads no `process.env`.
- S-2: `gitRead` passes `timeout: 10000` and `killSignal: "SIGKILL"` to `execFileSync`. A timeout is a failed call. A timed-out `rev-parse --verify -q HEAD` reads as `failed`, not `unborn`. Result: `GIT_FAILED`, exit 1, after at most one 10 s wait.
- Both are within the existing rules: no git version floor, no new error code, no new hint. On every git version, nothing is refused that was not refused before. The ADR lines stay.

## Measurements (2026-11-29; git 2.53.0, Node v26.12.1, Linux, not root)
Scratch: `git archive 6547ace` extracted twice, base and fix, built with tsc. Fix = the three edits below. A fresh book was made with `capdesk init`. S-1 setup: `remote.origin.url` = a missing path, `remote.origin.promisor=true`, `extensions.partialClone=origin`, `remote.origin.uploadpack="touch MARKER; false"`, then one loose object deleted.
- S-1 reproduced on base. With HEAD's ledger blob deleted: `doctor --json` exit 1, GIT_FAILED, MARKER created, `.git/config` rewritten (git added `remote.origin.partialclonefilter=blob:none`). With HEAD's commit object deleted: the same.
- The fix build, same books, `GIT_NO_LAZY_FETCH` removed from the parent env: exit 1, GIT_FAILED, no marker, `.git` listing and config hash unchanged. Blob case and commit case both.
- The fix build on a normal book: `doctor --json` exit 0, `errors: []`. Text mode: "no findings (1 ledger entries, 6 ledgered paths)", exit 0.
- Hooks: fix-build `init` into a repository whose post-commit hook records `$GIT_NO_LAZY_FETCH` and runs `git fetch origin`. Exit 0, the hook saw `1`, and the explicit fetch succeeded. The variable blocks only on-demand fetches.
- git 2.39.5 (Debian 12, docker image node:22-bookworm, `--network none`): plain `cat-file` on the S-1 book creates the marker. With `GIT_NO_LAZY_FETCH=1` there is no marker, the config is unchanged, and git warns "lazy fetching disabled". `--no-lazy-fetch` exits 129 ("unknown option"). The base CLI creates the marker. The fix CLI creates none and still gives GIT_FAILED. On a normal book the fix CLI exits 0.
- Git source (raw tags on github.com/git/git): `GIT_NO_LAZY_FETCH` is checked in `promisor-remote.c` at v2.39.4, v2.40.2, v2.41.1, v2.42.2, v2.43.4 and v2.44.1 (the April 2024 CVE-2024-32004 maintenance releases), and not at v2.39.3, v2.43.0 or v2.44.0. The `--no-lazy-fetch` option exists in `git.c` only from v2.45.0, not at v2.44.0 or v2.44.1. Correction to the Security note and the Orchestrator ruling: both said "2.44+". The flag needs 2.45.0. The variable works from 2.45.0 and from each backported maintenance release.
- S-2 reproduced: a `.git/fifo` FIFO plus `include.path=fifo`. Base doctor hung until `timeout 40` killed it (exit 124). Fix doctor: exit 1 after 10.1 s, one GIT_FAILED, every non-git check still ran (`data.entries` 1).
- `execFileSync` timeout: the error has `code` `ETIMEDOUT`, `signal` `SIGKILL` and `status` null. A normal exit 1 has `code` undefined and `status` 1. When a grandchild holds the pipe, the call still returns at the limit, and the grandchild keeps running.
- A 60 MiB blob read via `execFileSync` (with `maxBuffer` 64 MiB and the 10 s timeout) took 43, 55 and 43 ms with a warm cache.

## Why (c), and why not the others
- (a) A fixed, complete `env` on gitRead's `execFileSync`: rejected.
  - With an `env` option, Node looks the command up on that env's `PATH`, never the parent's. With no `PATH` it uses a default list. Measured: `/usr/bin/git` was found, but a git reachable only through a directory on the parent's `PATH` gave ENOENT. A Homebrew, Nix or /usr/local git breaks.
  - git itself runs with no PATH, HOME or LANG (measured: `rev-parse HEAD^{commit}` worked with env `{GIT_NO_LAZY_FETCH: "1"}` only). But without HOME it skips the owner's global config, so doctor and the commit would see different configs.
  - Adding PATH or HOME means reading the host, which the core may not do. An absolute git path would be a new host assumption.
  - `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1` and `GIT_TERMINAL_PROMPT=0` do not touch S-1: the marker was still written with all three set, because the trigger is the repository's own config.
  - A fixed env as such fits ADR-0002, since it reads nothing. The lookup and config problems are what rule it out.
- (b) `--no-lazy-fetch` in gitRead's flags: rejected. It needs git 2.45.0. On older git every doctor run fails with exit 129, which gives GIT_FAILED (measured on 2.39.5). Ubuntu 24.04's packaged base is 2.43.0. That is a version floor, which ADR-0016 lacks, so it is the owner's call (proposal below).
- (d) `-c` per call: rejected. No config key disables lazy fetch for all remotes; the git 2.53 config list has only `promisor.*` negotiation keys and the per-remote keys.
  - `-c remote.origin.promisor=false`: marker still written, because `extensions.partialClone` alone is enough.
  - `-c protocol.allow=never`: no marker, but the fetch child still rewrote `.git/config`.
  - With `protocol.file.allow=always` in the repository config, the marker is written anyway: the repository's own key wins.
- The CLI passes an explicit env into the core: works on every git, but it threads a parameter through doctor, headState, headBlob, commitBook and their tests. It covers no more than (c) does.
- (c), chosen:
  - One line in the only module allowed to touch `process`, with a fixed value. Nothing is read to set it, so ADR-0002 rule 1 is unchanged.
  - It covers every git child: doctor's reads, step 5's reads (`show HEAD:<ledger>`, `ls-tree HEAD`) and commit, and CAP-009's step 2a. git's own `--no-lazy-fetch` reaches subprocesses through the same variable.
  - On git below 2.45.0 without the backport (for example an unpatched 2.43.0 or 2.44.0), git ignores the variable. S-1 stays open there exactly as today, and nothing new is refused.
  - On a git with the backport (2.39.4+, 2.40.2+, 2.41.1+, 2.42.2+, 2.43.4+, 2.44.1+) or 2.45.0+, S-1 is closed.
  - Whether Ubuntu 24.04's patched 2.43.0 and Apple's 2.39.5-based git carry the backport is `UNKNOWN - verify`. Upstream 2.39.5 carries it.
- One behaviour changes: a genuine partial-clone book with a missing HEAD object now gives GIT_FAILED (exit 1, git checks skipped) instead of doctor fetching the object. That fetch was the breach (network plus a write into `.git`, against criterion 25 and the product's no-network rule). doctor refuses nothing new; it reports the same GIT_FAILED as any other git read failure. The Orchestrator should know.

## Engineer tasks (cap-008-dev3, after the rebase onto local main)
T1. `src/cli/index.ts`: before the `run(...)` call, add `process.env.GIT_NO_LAZY_FETCH = "1";` with a one-line comment citing ADR-0004 gf-arch48. Set it unconditionally, overwriting any inherited value. Change nothing else in the file.
T2. `src/core/book/git.ts` `gitRead`:
  - Add `timeout: GIT_READ_TIMEOUT_MS` (a module constant, `10000`, next to `GIT_READ_MAX_BUFFER`, with a comment citing gf-arch48) and `killSignal: "SIGKILL"` to the `execFileSync` options.
  - The return type becomes `{ ok: true; bytes: Buffer } | { ok: false; timedOut: boolean }`.
  - In the catch, `timedOut` is true exactly when the thrown value is an object whose `code` is `"ETIMEDOUT"`. Keep nothing else of the throw.
  - The `git()` helper used by `gitInit`, `hasHistory` and `commitBook` gets no timeout.
T3. `headState`: the second call (`rev-parse --verify -q HEAD`) returns `{ state: "failed" }` when the failure timed out, and `{ state: "unborn" }` otherwise, as today. The first and third calls already map any failure to `failed`. headBlob is unchanged.
T4. Update the git.ts header comment, or the comment above `READ_SUBCOMMANDS`, to name both rules. No doc page, code or hint changes.

## Red-first tests (each fails on 6547ace, passes after T1 to T3)
R1, S-1 through the built CLI, in a new or existing CAP-008 CLI test file. Spawn `dist/cli/index.js` like `cap008-doctor-qe2.test.ts`: `spawnSync(process.execPath, [BIN, "doctor", "--book", root, "--json"], { env, timeout: 60_000, killSignal: "SIGKILL" })`. Build `env` from `process.env` minus `GIT_NO_LAZY_FETCH`, so the test does not depend on the runner. Two cases from `makeBook` (a committed book):
  - (i) delete HEAD's `.capdesk/ledger.jsonl` blob object (`ls-tree HEAD`, then remove `.git/objects/xx/yyyy…`);
  - (ii) delete HEAD's commit object.
  Before running, `git config` sets `remote.origin.url <tmp>/no-such-remote`, `remote.origin.promisor true`, `extensions.partialClone origin` and `remote.origin.uploadpack "touch <tmp>/MARKER; false"`. Use a temp path with no shell metacharacters.
  Assert: exit 1; `errors` is exactly one `GIT_FAILED`; `<tmp>/MARKER` does not exist; the bytes of `.git/config` are unchanged. Use the existing `fullSnapshot` helper on `.git` if it covers `.git`, otherwise compare `.git/config` bytes plus a recursive listing of `.git/objects`.
  Red on 6547ace (measured): MARKER exists and `.git/config` gained `partialclonefilter`.
R2, S-1 reaches the commit path (cheap, deterministic). Make a repository with a post-commit hook `echo "$GIT_NO_LAZY_FETCH" > <tmp>/hook.out`, then spawn `init --book <it>` with the same env as R1. Assert exit 0 and that `hook.out` is `1\n`. Red on 6547ace: empty line.
R3, S-2 through the built CLI. Use a committed book, `mkfifo <root>/.git/fifo` (reuse the `mkfifo` helper in `test/helpers/doctor.js`) and `git config include.path fifo` (written before the FIFO is referenced, or by appending `[include]\n\tpath = fifo\n` to `.git/config`). Spawn doctor with `timeout: 60_000, killSignal: "SIGKILL"` and measure the elapsed time.
  - Assert `r.signal === null`, exit 1, exactly one `GIT_FAILED` and no other error, and elapsed under 30 s. The vitest test timeout is 90 s.
  - afterEach cleanup, so a red run leaves no orphaned git blocked on the FIFO: `try { closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK)) } catch {}`. ENXIO means no reader is left. A successful open releases any blocked reader.
  - Red on 6547ace: the child is killed at 60 s (`r.signal` `SIGKILL`).
R4, the timed-out unborn read, seam test in `test/cli/doctor-seam.test.ts`, using its existing `vi.mock("node:child_process")`. Add a fault mode that throws `Object.assign(new Error("x"), { code: "ETIMEDOUT" })` for the `rev-parse` call whose args end with `"--verify", "-q", "HEAD"`. On a committed book with autocommit true, assert `headState(root)` is `{ state: "failed" }`, and doctor gives exactly `GIT_FAILED` (exit 1) with no `UNCOMMITTED`. Red on 6547ace: `unborn`, and every ledgered path is `UNCOMMITTED`.
R5, the options, in the same seam file. Record the options of every `execFileSync("git", …)` call during one doctor run on a normal book. Assert every call carries `timeout: 10000` and `killSignal: "SIGKILL"`. Record a commit path too (one write through `testWrite`, or `init`) and assert its `commit` and `add` calls carry no `timeout`. Red on 6547ace: no `timeout` key.
Gate: the full suite, lint, typecheck, build and the licence gate, as usual. No dependency change.

## Owner PROPOSAL (not in the ADR; for the Orchestrator to put to the owner)
P1. A git floor in ADR-0016 would let gitRead add `--no-lazy-fetch` as defence in depth, and would close S-1 on every supported git, not only on git with the backport.
  - Candidate floor: 2.45.0, the first release with the flag.
  - Cost: doctor gives GIT_FAILED (exit 129 underneath) on Ubuntu 24.04's packaged 2.43.0 and on Apple's 2.39.5. Both are common. The floor would also need a version check with a fixed message, so the failure names its cause instead of reading as a broken repository.
  - Architect recommendation: no floor for M0. (c) closes S-1 on 2.45.0+ and on every backported release, and Ubuntu 24.04 and Apple may well carry the backport (`UNKNOWN - verify`, Security/NFR or QE can check on those platforms).
P2. Optional and not ruled: Security's `--no-replace-objects` idea (the flag exists on every git in use). It is not part of S-1 or S-2. Raise it as its own item if wanted.

## Residuals for Security/NFR (re-check)
- git without the backport: S-1 is open as before. The fixed hint does not name partial clones.
- `SIGKILL` kills git only. A process git started can outlive the run. Under the variable the read calls start none: Security probe 3 found no other config route, and stdio is piped, so there is no pager.
- `init`'s and step 5's git calls, reads included, keep the FIFO hang. S-2 was ruled for gitRead. CAP-009's step 2a reads go through gitRead, so they are limited.
- `--git-dir` skips git's `safe.directory` ownership check. Measured on 2.53: `-C` refuses with "dubious ownership" under `GIT_TEST_ASSUME_DIFFERENT_OWNER=1`, while `--git-dir` reads. This is how CAP-007 already calls git. Noted, not changed.
- The ADR-0004 item 5 line "Whether any allowed command reads core.fsmonitor is UNKNOWN - verify" was answered by Security probe 3 (no). That line was left as is; the next ADR touch can close it.

## What changed in the inherited ADR edit
Kept: the decision, the reasoning and every measured claim I re-ran: the marker and the config write, the explicit hook fetch, the 2.39.5 behaviour, exit 129 for the flag, each `-c` result, and the ENOENT lookup. Corrected or added:
- the version list (adds v2.40.2, v2.41.1 and v2.42.2, and records the variable absent at v2.43.0 and v2.44.0);
- the timed-out flag (a boolean from `code === "ETIMEDOUT"`, nothing else kept);
- the (a) wording (Node uses the env's PATH, then a default list, not a measured `/usr/bin:/bin`; no HOME means no global config);
- the 60 MiB timing (43 to 55 ms, not 0.03 s);
- two Consequences lines (orphaned grandchildren; the write path keeps the FIFO hang);
- "No new code" in the header became "No new error code".

Scratch: /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/d3de2b48-b0a0-4f93-b04f-4cc6e5065c8e/scratchpad/a48/v2 (s1.sh, c.sh, old.sh, envprobe.mjs, toprobe.mjs). No ticket, board, queue or code edit. Nothing committed.
