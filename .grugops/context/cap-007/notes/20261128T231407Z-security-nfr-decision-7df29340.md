---
id: 20261128T231407Z-security-nfr-decision-7df29340
kind: decision
by: security-nfr
at: 2026-11-28T23:14:07.680Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - NFR-14
  - NFR-03
  - NFR-10
  - NFR-04
  - ADR-0004
  - ADR-0016
  - ADR-0026
  - src/core/book/open.ts
  - src/core/book/ledger.ts
  - src/core/book/paths.ts
  - src/core/book/lock.ts
  - src/core/book/git.ts
  - src/core/book/init.ts
  - src/core/book/writer.ts
  - test/cli/book-sec.test.ts
  - grugops/ticket-to-pr-CAP-007
supersedes: 
seal: sha256:a9aa517038f953f93c915cf4e675d77f0cd6e291fb0d32e67fc742a80122c2ab
---

Security/NFR review of CAP-007 (subtask cap-007-sec2, Workflow 04 In Security/NFR). Result: BLOCKED. One required fix (R1, high), one ruling with a fix I recommend for the same round (R2, medium), and eight risks for the owner to accept.

Reviewed branch grugops/ticket-to-pr-CAP-007 at head 6bab330 in an isolated worktree, plus my test commit ff1d081 on top (final head ff1d081). Read:
- QE verdicts 20261128T221424Z-qe-e2e-observation-1490b1b5 and 20261128T230230Z-qe-e2e-observation-a7e0fb15;
- the engineer reports 20261128T215952Z-software-engineer-observation-cf09e24a (residuals) and 20261128T224521Z-software-engineer-observation-7b088c3f (fix round);
- the Tech Lead re-plan 20261128T222004Z-tech-lead-decision-82060276 and its confirmation 20261128T223132Z-tech-lead-decision-aa75e1c6;
- gf-arch21 rulings 20261128T223038Z-architect-design-decision-370f4e0e (ADR-0004 item 2 rule e, gap 8 and the crash-mid-break residual are routed here);
- ADR-0004 and ADR-0016 (platforms: Linux and macOS; Windows only through WSL; native Windows later), NFR-14 and design sections 4, 9 and 11.
No earlier security-nfr note exists in cap-007. Every src/core/book file was read in full. src/ was not edited. Nothing was pushed or merged. The board and the ticket were not touched.

Threat model used. capdesk is a local, single-user CLI. Agents call it, and harness permission rules are speed bumps, not a boundary (design 11). Anyone who can already write files as the owner gains nothing from capdesk. So the question is whether data capdesk receives can turn a capdesk write into a write outside the book. That data is the book's own tree (git stores symlinks, so a clone, pull or merge can deliver one), and later the change-set paths that commands build from input.

## Probes (scratch, not committed; Linux, Node v26.12.1, git 2.53.0)
- Script: scratchpad sec2/probe.mjs; output: sec2/run/probe-out.txt. It ran against the built dist/ in temp books under the scratchpad.
- P1. `.capdesk` is a symlink to a directory outside the book. The write gave GIT_FAILED (exit 1). The outside ledger went from 1 line to 2, and the lock was created outside. notABook still calls it a book, because it uses statSync.
- P2. `.capdesk/ledger.jsonl` is a symlink to an outside file. The write exits 0, and the outside file gains the entry line. Nothing tells the owner.
- P2b. `.capdesk/config.yaml` is a symlink to an outside YAML file. The write gives CONFIG_INVALID with `field` set to the outside file's extra key name, so the outside text reaches CLI output.
- P3. Rule e spellings, each in a fresh book followed by a clean write:
  - Each of these jams auto-commit, giving GIT_FAILED on that write and the next: `.git./config`, `.git /config`, `git~1/config`, `GIT~1/config`, `.git::$INDEX_ALLOCATION/config`, `.git.../x`, `.git. ./x`, `.git:x`, `sub/.git./config`, `sub/git~1/config`. Afterwards there is still 1 commit and 3 paths are dirty. git refuses them because core.protectNTFS is on by default.
  - These are accepted and committed on Linux, as distinct names: `.g<U+200C>it/config`, `.git<U+FEFF>/config`, `.capde<U+017F>k/ledger.jsonl`, `.capdesk./ledger.jsonl`, `.capdesk/ledger.jsonl.`.
  - `.capdesk/lock.break/x` is accepted and committed (QE new gap 1, confirmed).
- P4. An inherited GIT_INDEX_FILE that points outside the book. The write is ok, and git creates or overwrites that outside index file. P4b: an inherited GIT_OBJECT_DIRECTORY gets 7 entries written outside, then GIT_FAILED.
- P5. Gap 8: `.git` is a symlink, or a gitfile, pointing at an outside empty repository. init is ok, and the outside repository gains 1 commit. P5c: if the outside repository has history, init refuses with INIT_TARGET_NOT_EMPTY (the gap 7 check).
- P6. A leftover `.capdesk/lock.break`. A free lock is still taken (ok). With a stale lock as well, the write gives BOOK_LOCKED with the guard hint. P7: a stale lock from another host is never broken.

## R1. REQUIRED, severity high, blocking: the writer's fixed paths are followed through symlinks out of the book (QE new gap 4)
- What: `.capdesk` is followed as a symlinked directory, and `.capdesk/ledger.jsonl` as a symlinked file. capdesk then appends the ledger entry, and creates `.capdesk/lock` and `.capdesk/lock.break`, outside the book root (P1, P2).
- Why it blocks:
  - It breaks the NFR-14 target "0 core writes outside the book root", measured.
  - It also breaks the ticket's Scope bullet "symlinks leading out of the book refused (NFR-14)".
  - The default map gives an L1 failure, V5.3.2: a file path built from file metadata the book can carry, without strict validation. So the severity is high. I do not override it. `security.block_on: high`.
- Likelihood: low. It needs a symlink in the book, and git can deliver one by clone or pull.
- Impact: one JSON line appended to any file the owner can write, and lock files created in any directory the owner can write. The content of the line is the core's own. In P2 the result is exit 0, so nothing tells the owner.
- Fix: refuse the book when `.capdesk` is not a real directory (use lstat; a symlink is refused) or `.capdesk/ledger.jsonl` is not a regular file (lstat).
  - In the CLI book gate, notABook can do this: switch statSync to lstatSync and add an lstat of `.capdesk`. That gives NOT_A_BOOK with exit 2 and needs no new code. The ADR-0026 definition "a regular file" already reads naturally as lstat.
  - The Architect may choose PATH_REFUSED with `file: .capdesk` instead. The tests do not pin the code.
  - Measured in a scratch copy of the tree (the worktree src was not touched): this 3-line notABook change turns both red tests green, and test/cli/book.test.ts plus test/core/book stay green (12 files, 179 of 179).
- Defence in depth, recommended but not required: open the ledger for append and for reads with O_NOFOLLOW. That closes the gap between the gate and the writer.
- Tests: commit ff1d081 adds test/cli/book-sec.test.ts with 2 tests, red today:
  - "refuses a book whose .capdesk is a symlink to a directory outside it, writing nothing there". Today: exit 1, and the outside ledger and lock are written.
  - "refuses a book whose .capdesk/ledger.jsonl is a symlink to a file outside it, leaving that file unchanged". Today: exit 0, and the outside file is appended.
  - Each asserts exit 2, every outside file byte-identical (no ledger line, lock or guard), and the book snapshot (files, HEAD, commit count) unchanged.
  - They run through the CLI, so they hold wherever the refusal sits. Test integrity applies: they stay byte-unchanged, and a dispute goes in a note.
- Also recommended in the same change, low severity on its own: refuse a symlinked `.capdesk/config.yaml` and `.capdesk/state.yaml` too, with lstat or O_NOFOLLOW (P2b). Otherwise outside YAML key names reach `field`. Its G/W/T: given `.capdesk/config.yaml` is a symlink to an outside YAML file with an extra key K, when a read test command runs, then exit 2 and no output contains K.

## R2. RULING on rule e (gf-arch21 Q8e), plus QE new gap 1. Severity medium, recommended for this round; the owner may accept it with a deadline instead
Ruling: the spelling rule in src/core/book/paths.ts refuses the following, in every segment.
- First fold each segment: remove the code points git's is_hfs_dotgit ignores (U+200C, U+200D, U+200E, U+200F, U+202A to U+202E, U+206A to U+206F, U+FEFF), then compare `segment.toUpperCase().toLowerCase()`.
  - That maps U+017F to `s` and U+212A to `k`.
  - JS toLowerCase alone does not map U+017F, and case-insensitive APFS may fold it to `s` (macOS: UNKNOWN - verify).
- NTFS (git's is_ntfs_dotgit): cut the folded segment at the first `:`, then strip trailing `.` and space characters. Refuse it if the result is `.git` or `git~1`.
- Reserved: apply the same fold to every segment of the path. Refuse the path if it equals, or lies under, `.capdesk/ledger.jsonl`, `.capdesk/lock`, `.capdesk/lock.break` or `.capdesk/scratch`.
  - This covers `.capdesk/lock.break/x` and `.capdesk/scratch` written as a file (QE new gap 1).
- Not required: NTFS trailing-dot aliases of the reserved names (`.capdesk./ledger.jsonl`). Native Windows is not a supported platform (ADR-0016), and a book on a WSL `/mnt/c` drive is not promised. Stripping them is cheap and allowed.

Why medium and not blocking:
- No M0 command builds a path from caller or agent text today, so nothing reachable exploits this now.
- On Linux the measured effect is a jam. That breaks the ADR-0004 gf-arch21 principle "every path the writer accepts is one git can record", and it makes the GIT_FAILED hint false.
- On macOS, git's core.protectHFS (on by default there) makes the HFS-ignorable spellings jam too. On an HFS+ volume they would write into `.git`. For example, a planted `.git/hooks/pre-commit` would then run on the next auto-commit. UNKNOWN - verify; this host is Linux.

Deadline if the owner accepts R2 instead of fixing it now: before the first command that puts caller or agent text into a path segment. Examples are `runs/<id>/proposals/<name>`, artifact submit and CAP-017 imports.

G/W/T:
- Given a book, when the writer applies each of these, then exit 2 with PATH_REFUSED naming the path, the snapshot is unchanged, and the next clean write is ok with `git status --porcelain` empty:
  - `.git./config`, `.git /config`, `git~1/config`, `GIT~1/config`, `.git::$INDEX_ALLOCATION/config`, `.git:x`, `.git. ./x`;
  - `sub/.git./config`, `sub/git~1/config`;
  - `.g<U+200C>it/config`, `.git<U+FEFF>/config`, `.capde<U+017F>k/ledger.jsonl`;
  - `.capdesk/lock.break/x`, `.capdesk/ledger.jsonl/x`, `.capdesk/lock/x`, and `.capdesk/scratch` with the scratch directory absent.
- These stay allowed: `.gitkeep`, `a/.git-x/y`, `a/x.git`, `git~2/x`, `.capdesk/lock.breaker`, `.capdesk/scratchpad/x`.
- Build every non-ASCII character with String.fromCodePoint.
- Run the same tests on the macOS CI jobs.

## Risks for the owner to accept (proposed risk owner: the owner, Olger Oeselg; each needs his acceptance)
- K1. Gap 8: a `.git` symlink or gitfile pointing outside the book.
  - init commits into that repository when it is empty (P5, P5b). Every later auto-commit lands there too.
  - Likelihood low: git never checks out a `.git` entry, so only a local actor makes one. Impact low. Worktrees and `--separate-git-dir` are legitimate setups.
  - Ruling: the git directory the owner designates counts as part of the book for NFR-14.
  - Recommendation: accept. Doctor (CAP-008) may report a `.git` that is not a directory as information.
- K2. Inherited git environment (engineer residual).
  - GIT_INDEX_FILE, GIT_OBJECT_DIRECTORY, GIT_CONFIG_PARAMETERS and similar still reach git. P4 measured an outside index file written; P4b measured objects written outside.
  - Likelihood low: capdesk would have to run under a git hook or a launcher that sets these, and the invoker's environment is trusted like argv. Impact low to medium: another repository's index is overwritten, which can be recovered.
  - Recommendation: a follow-up ticket. src/cli builds the git child environment with every GIT_* variable removed and passes it to the core git runner. That keeps the ADR-0002 rule that src/core never reads process.env.
- K3. A leftover `.capdesk/lock.break` after a crash mid-break.
  - Fails safe: BOOK_LOCKED with a fixed hint naming the file, and only when a stale lock also exists. A free lock is still taken (P6).
  - The window is microseconds after a crash that itself left a stale lock. Likelihood very low; impact is availability, recovered by hand as the hint says. Doctor reports it once CAP-008 exists.
  - Recommendation: accept. The guard is never auto-broken, which is the correct direction.
- K4. Symlink TOCTOU between the step-3 check and mkdir or rename (engineer residual), and a hard link at `.capdesk/ledger.jsonl` (O_APPEND writes through to the shared inode).
  - Both need a concurrent or prior local writer acting as the owner, and git delivers neither (clones make no hard links). Node has no openat.
  - Recommendation: accept, low.
- K5. The stale-lock break trusts the host string (engineer residual).
  - Two machines with the same hostname sharing one book on a network drive could break a live lock. Recommendation: accept, low. Shared network drives are not a promised setup.
- K6. Text-mode entry names until CAP-055 (engineer residual).
  - An LF in a name splits a line, and JSON stays exact. CAP-055 is in integration batch 2, so this closes on rebase. Accept, low.
- K7. QE new gaps 2 and 3 (a file-to-directory change across a failed commit jams auto-commit; a corrupt HEAD leaves a half-made book at init).
  - These are availability and recovery problems, not security. Gap 2 needs a delete, and M0 has none (ADR-0009). Gap 3 needs a corrupt `.git/HEAD`.
  - Low. The Tech Lead schedules them. QE new gap 1 is folded into R2.
- K8. Gap 9 (ledger tampering is not detected by the writer). CAP-008 and CAP-009 cover it, by plan. Accept until they land; doctor is the detection control (design 4, NFR-04).

## Checked and holding (evidence)
- Command injection into git (L1 V1.2.5): PASS.
  - git runs through execFileSync with an argv array and no shell (git.ts).
  - `--literal-pathspecs` is on every call, and every pathspec list follows `--`.
  - The commit message is `capdesk: <registry command name>` plus a fixed trailer, each a separate `-m` argument. The `-c` pairs are fixed constants.
  - `--git-dir` and `--work-tree` come from the CLI's --book as single argv elements. `HEAD:.capdesk/ledger.jsonl` is a constant.
  - No eval or dynamic code (V1.3.2).
- Change-set path traversal (V5.3.2, V2.2.1, V2.2.2 for the change-set half): PASS. Covered:
  - absolute paths, backslash, NUL, empty, `.` and `..`;
  - `.git` in any segment, case-insensitive;
  - reserved names;
  - any symlink below realpath(root), the final component included;
  - a non-directory parent;
  - a directory as target, a parent and its child in one change set, and a delete of a missing path.
  - Temp files are removed with rmSync force (which does not follow a link) and then opened `wx`. QE's mutations confirm each guard.
- Lock (ADR-0004 step 2): PASS.
  - takeLock removes a lock only under the O_EXCL guard, after a byte-equal re-read and a fresh stale check, and ENOENT is tolerated.
  - `wx` never follows a final symlink.
  - releaseLock removes the lock only when the content matches.
  - The QE 12-process and the engineer's 2-process 30-round races are green.
- Secrets and disclosure: PASS. capdesk handles no secrets. git stdout and stderr are never echoed (every catch maps to the fixed GIT_FAILED). The lock holder's host is never echoed. Messages are fixed text, and paths go in `file`. The one exception is P2b, folded into R1's recommendation.
- Hooks and signing are the owner's and are honoured. A hostile `.git/config` (hooksPath, fsmonitor) can only be planted locally, because git never clones it. git's own safe.directory ownership check fails safe as GIT_FAILED.
- Failure signal: every failure mode leaves a stable code (PATH_REFUSED, FILE_IMMUTABLE, BOOK_LOCKED, GIT_FAILED, the LOCK_BROKEN warning). There are no logs or metrics, as expected for a local CLI. GIT_FAILED does not show git's reason, by design, so the owner runs git to diagnose.
- ASVS L1 filter: 70 requirements. The ones with a surface in this change are V1.2.5, V1.3.2, V2.2.1, V2.2.2 and V5.3.2. The others concern HTTP, cookies, CORS, authentication, sessions, tokens, WebSocket and uploads; this local CLI writer has none of those surfaces, so they are not applicable.
- NFRs reviewed:
  - NFR-14: fails on R1; R2 is latent.
  - NFR-03: one entry per write holds.
  - NFR-10: refusals are exit 2 and leave the book unchanged, per QE.
  - NFR-04: readonly holds. Detecting out-of-band changes is doctor's job (CAP-008).
- compliance_regime is empty. The book holds personal financial data, but this change adds no new exposure of it: no network, no telemetry, and output is codes and paths. No hand-off to the Compliance Officer is needed for this change.

## Gate (final head ff1d081, Linux, Node v26.12.1, git 2.53.0)
- npm ci and npm run -s build: exit 0.
- npm run -s lint: exit 0. npm run -s typecheck: exit 0. Prettier is clean on the new file.
- vitest (JSON reporter): exit 1. Total 1052: passed 1050, failed 2, pending 0, todo 0. The 2 failures are exactly the R1 red tests in test/cli/book-sec.test.ts.
- Not run: macOS and Node 24.11 (CAP-004 CI matrix): UNKNOWN - verify. The plan's three PR records are still for a human.

## Next
- Hand back to the Software Engineer with R1, which is required. R2 is recommended for the same round, because it is the same module and about 20 lines.
- CAP-007's Tech Lead moves are spent (20261128T223132Z-tech-lead-decision-aa75e1c6). So the Orchestrator and the Tech Lead decide the route under Workflow 04 step 15.
- The owner answers once: fix R2 now, or accept it with the deadline above. He also accepts or rejects K1 to K8.
- After the fix, Security/NFR re-checks R1 (and R2 if fixed). No other re-review is needed from this role.
