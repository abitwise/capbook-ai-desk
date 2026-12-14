---
id: 20261214T193546Z-security-nfr-observation-9854f101
kind: observation
by: security-nfr
at: 2026-12-14T19:35:46.202Z
verified_by: 
confidence: high
refs:
  - CAP-091
  - cap091-sec
  - 99474599
  - 58d2da61
  - c1a86936
  - NFR-10
  - NFR-14
  - ADR-0026
  - V2.2.1
  - V5.3.2
  - 17112889
  - 51525715
  - 2313b288
  - CAP-087
  - CAP-060
  - CAP-146
  - CAP-092
  - CAP-079
supersedes: 
seal: sha256:9defd3ee3de245f86b8baeebbd70e6bdfbb4a13bdbbc360d0b8e9adebec03320
---

# cap091-sec (security-nfr): CAP-091 result PASS_WITH_RISKS (product 99474599, QE head 58d2da61)

Task cap091-sec, 2026-12-14. Reviewed `git diff main...58d2da61` (init.ts +37/-6, one docs/commands.md sentence, two new test files). Read: ticket CAP-091, Tech Lead plan 51525715, dev notes 357f5b2e and af776832, QE decision 17112889 with observations 60d80f2b and a6c19bf4, and CAP-087 Security note 2313b288 (R3). Config: lean, asvs_level L1, block_on high, compliance_regime []. Real kernel, Linux, uid 1000, Node 26.14.0. Read only: no product or test file changed, no stash, no push, no merge into a real branch, no suite lock, no heavy file, no full suite.

## Result: PASS_WITH_RISKS. No required fix.
CAP-087 R3 is closed for the cases in scope: a target at 000, 0100, 0300, 0600 or 0644, or a book root at 000, now gets one `INIT_TARGET_NOT_EMPTY` with exit 2 and nothing written. It no longer gets `INTERNAL_ERROR` with scandir text and a stack, or `GIT_FAILED` with the `.git` hint.

## Review points (evidence)
- **Disclosure (NFR-14 as the ticket reads it; ASVS V2.2.1 L1).** The message is `cannot check the target directory (<ERRNO>): <book>`.
  - `<ERRNO>` comes from `errnoOf` (read.ts:68), an allow-list `^[A-Z][A-Z0-9_]*$` that otherwise gives `UNKNOWN`. No `err.message`, syscall or stack reaches the result. QE mutant M12 (Node's message in place of the errno) is killed by 10/13 tests.
  - `<book>` is the `--book` path the owner gave, resolved but not symlink-resolved. Probe P2: a `--book` symlink to a 000 directory names the link path, never the real target.
  - Text mode sends the message through `escapeValue` (main.ts:648). Probe P1: a `--book` holding LF and ESC renders as `\x0a` and `\x1b`, one `capdesk:` line, no raw ESC. JSON keeps the exact value, as ADR-0007 intends.
  - PASS.
- **No write on refusal (NFR-10).** Both new returns (`cannotCheck`) come before `mkdirSync`, `gitInit` and `takeLock`. QE's snapshot equality covers 000, 0100, 0300, 0600, 0644, book 000, book 0100/0300 and ENAMETOOLONG. Probes P1 to P3 showed equal snapshots too. PASS.
- **Symlinks.** Step 4 is `lstatSync(<dir>/.capdesk)`, so a `.capdesk` symlink is never followed. Probe P3: `.capdesk` pointing to a 000 directory, or to `/`, gives `BOOK_EXISTS` with nothing written, and nothing about the link target is probed or disclosed. QE covers a dangling link (mutant M3). The `--book` path itself is followed by `statSync`, as before the change. PASS.
- **TOCTOU.** stat(book), lstat(.capdesk), readdir and then mkdir/git are not atomic. That is unchanged by this ticket, and the change narrows nothing. Every race outcome the change adds ends in a refusal, never a write. The book becomes a file: lstat gives ENOTDIR, then readdir gives ENOTDIR, which is `cannotCheck`. The book is removed: lstat gives ENOENT, then readdir gives ENOENT, which is `cannotCheck`. The non-recursive `mkdirSync(.capdesk)` with EEXIST giving `BOOK_EXISTS` stays as the backstop. This is reasoned, not run (QE G2, mutant M4 is equivalent). ASVS V15.4.2 is L3, outside the L1 filter. See R-3.
- **ENAMETOOLONG.** Once `<dir>/.capdesk` passes PATH_MAX (`--book` of 4087 bytes or more on Linux), init refuses with `(ENAMETOOLONG)`, exit 2, and nothing is written. Main without CAP-091 gave `GIT_FAILED` exit 1 there, so this is an improvement. A pre-existing band just below the limit remains; see R-1.

## Accepted risks (owner of each: the human owner, LOW/INFO under the Orchestrator's delegation)
- **R-1 LOW, pre-existing, not introduced. Recommended disposition: accept for CAP-091. BA/PM decides whether to fold it into CAP-092 (also a `GIT_FAILED` path) or to leave it recorded only.** Probe P4 measured an empty `--book` of 4060 to 4086 bytes:
  - init gives `GIT_FAILED`, exit 1, with no stack;
  - from 4060 to 4082 bytes it leaves a `.git` directory in the target.
  The same probe against main's init.ts (c1a86936) gives identical results at 4060 to 4086. At 4087, main gives `GIT_FAILED` and the branch gives the clean `(ENAMETOOLONG)` refusal. docs/commands.md only promises that `GIT_FAILED` "creates no `.capdesk/`", and that holds. The residue sits in the owner's own empty directory at a pathological path length.
- **R-2 INFO (QE G4). Recommended disposition: accept, no change.** For ENAMETOOLONG, the fixed hint ("can be read and searched") does not fit the fault. ADR-0026 gf-arch55 fixes the hint text.
- **R-3 INFO. Recommended disposition: accept.** The target checks and the writes are check-then-act on the owner's own directory, by a single-user local CLI. Exploiting the gap needs write access to that directory. It is unchanged by this ticket.

## UNKNOWN - verify (carried, not findings)
- QE G1: the QE file has not been in a full-suite run. It closes at the batch gate.
- QE G3: the macOS errno for the chmod cases is still pinned as EACCES. It closes at the hosted macOS leg.
- Out of scope and unchanged: an unsearchable parent still gives `INTERNAL_ERROR` (CAP-079), and a 0500 target still gives `GIT_FAILED` (CAP-092).

## Trial merge onto current main c1a86936 (holds batches 47 and 48: CAP-060, CAP-146)
- `git merge-tree --write-tree main 58d2da61`: exit 0, tree d3c77e3f. Against 99474599: exit 0, tree 45b3a2cb.
- Throwaway detached worktree (scratch), `git merge --no-ff --no-commit 58d2da61`: "Automatic merge went well". Only docs/commands.md was auto-merged. The merged init paragraph is the branch's sentence over main's text, with no conflict markers.
- `init.ts` is unchanged on main since the cut f77493e4. CAP-060 and CAP-146 changed `git.ts` only (the gitInit HEAD check, and hasHistory judged by HEAD when refs cannot be listed). Both are reached only after CAP-091's checks pass. No init test on main uses chmod, so the earlier refusal cannot pre-empt their cases.
- On the merged tree each of these single light files passed (84/84): cap091-init-target 10, cap091-qe 13, cap060-init-head 2, cap060-qe-init 4, cap146-init-ref 6, cap146-qe-init-ref 4, init.test 15, cap087-qe 24, init-escape 3, init-escape-qe5 3. Also: privacy 5, cap097-docs 8, codes 18, and `npm run typecheck` exit 0.
- Commands: `taskset -c 0 timeout -s KILL 300 npx vitest run <file> --maxWorkers=1 --coverage.enabled=false`.
- The worktree was then aborted, removed and pruned. main, the product branch and the QE branch are unchanged. No temp residue.

## Checklist (L1 filter)
- V2.2.1 PASS: the errno token is allow-listed.
- V5.3.2 PASS: the only derived path is the fixed `<book>/.capdesk`. `<book>` is the owner's own target, by design.
- Error-handling items V16.5.1 to V16.5.3 are L2 and outside the filter. They are met anyway for these cases: no stack, fail-closed refusal.
- Compliance: no personal, financial or payment data is touched and the regime is empty, so there is no hand-off.

## Board
I did not move the board. On this result the ticket can go from In Security/NFR to Ready for UAT. That move is the Orchestrator's.
