---
id: 20261214T082220Z-security-nfr-observation-305de6cb
kind: observation
by: security-nfr
at: 2026-12-14T08:22:20.156Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-sec
  - R62-2
  - NFR-10
  - NFR-14
  - V1.2.3
  - V2.2.1
  - V5.2.1
  - V5.3.2
  - 5e1168e7
  - d2ba93e3
supersedes: 
seal: sha256:6be84f8e9dab077e5433ec7695f73542059144ed22fc897242dbb9958d7008fe
---

# Security/NFR: CAP-083 evidence, NFRs reviewed, accepted risks (cap083-sec)

Product `grugops/ticket-to-pr-CAP-083` at 78e02bd8 and QE `grugops/qe-CAP-083` at b63492f0. I read the code with `git diff f71365a0..78e02bd8 -- src` (2 files: `src/core/book/versions.ts` +22/-1, `src/core/positions/commands.ts` +10/-1) and the two new test files. Config: lean, ASVS L1, block_on high, compliance_regime []. NFRs reviewed: NFR-10 and NFR-14 (output side). Origin risk: R62-2 (CAP-062 Security note 5e1168e7).

## Runs (throwaway worktree, removed afterwards)
The throwaway worktree was a detached checkout of b63492f0 under the scratchpad, with node_modules symlinked from /tmp/capdesk-cap083. Every vitest run was single-file under `taskset -c 0` with `--coverage.enabled=false`. **I made no full or heavy run, did not take the suite lock, and used no `git stash`.**
- At b63492f0: `test/cli/cap083-qe.test.ts` 15/15, `test/cli/cap083-diff-count.test.ts` 3/3, `test/core/book/cap082-qe.test.ts` 28/28.
- `git diff --stat main...b63492f0 -- src test`: 2 src files and 2 new test files. No merged test is edited.
- **Reverse-race probe** (an uncommitted probe file, deleted with the worktree). A node:fs seam failed exactly one listing of `positions/`: the 3rd after the doctor scan, which is `<a>`'s resolve listing. So `<a>`'s CAP-082 listing problem enters `reported` first, and then `<b>`'s read stops.
  - P1, `X` (1 broken) then `Y` (201 broken): 202 at the candidate. The order is the listing problem, Y's 200, then Y's count problem. Base f71365a0 gives 201: Y's count problem is dropped.
  - P2, `X` then `sha256:X+b*48` with 201 broken: 202 at the candidate, 201 at base.
  - P3, the bound: 250 broken for X and 250 for Y give exactly 402, with 2 entries naming `positions`. Base gives 401.
  - So the reverse order of the QE race was also a hidden stopped-read notice at base, and the fix closes it.

## NFR-10 (failure behaviour): PASS
- Every stopped read now reports its count problem: 2 of 2 (criteria 1 to 3, the QE edges and probes P1 to P3). Before the fix it was 1 of 2.
- Exit 2 holds in every case. `diffRefs` is read-only. The change adds no writer, lock or `applyChanges` call (the diff touches only the read loop and a pure predicate), so the CAP-062 read-only evidence (5e1168e7) still stands.
- Output stays bounded. A read emits at most one count problem, because the loop `break`s right after pushing it. So the two-argument form gives at most 200 + 1 + 200 + 1 = 402 errors, and the listing-race shape gives 202. P3 measured exactly 402 with 250 + 250 files.

## NFR-14 output side, and the fixed text of the count problem: PASS
- The count message is built from the constant `COUNT_PREFIX` plus two integers (`named.length` and `CHECK_ERRORS_MAX`). Its `file` is the kind constant. No book bytes, file name or argv reach it. The bytes are unchanged: the cap067 pins pass (QE d2ba93e3), and the strings in cap083-qe match exactly.
- The JSON and text renderers did not change. The listing problem's errno comes from CAP-082 and is unchanged. QE asserts that no forged text leaks.

## isCountProblem matching: PASS
- It matches only when all of these hold: `code === "FILE_MODIFIED"`, `file` is defined and has no `/`, and `message` starts with `COUNT_PREFIX`.
- Every candidate problem has `file` = `${kind}/${entry.name}`, so it contains `/` and cannot match. A directory entry name cannot contain `/` either, and VERSION_NAME filters names first.
- The listing problem starts with `the directory cannot be listed` and does not match. The heads count problem has `file` `.capdesk/state.yaml`, which contains `/`, and different text.
- QE's table (8 cases) pins each of these conditions. Every field the predicate reads is code-built, so a hand-placed file cannot forge a count problem.
- The predicate's one caller is `diffRefs`. `readVersion` and `checkRef` did not change.

## ASVS L1 items that apply
- V1.2.3 (JSON escaping): unchanged renderer; the new entries are fixed text.
- V2.2.1 (input validation): REF_FORM and checkRef did not change.
- V5.2.1 (size and DoS): the 200 cap per read holds, and the total is bounded at 402.
- V5.3.2 (paths only from trusted data): paths still come only from the listing.
- None of the other L1 items apply: there is no HTTP, authentication, session, cookie or password surface.

## Accepted risks (owner: Orchestrator under the owner's LOW delegation)
- **S83-1 LOW.** The rule's "never checks `reported`" half is not pinned by a committed test.
  - The QE race test pins the "never enters `reported`" half.
  - Suppose a regression kept count problems out of `reported` but still skipped them when `positions` was already there. Criteria 1 to 3, the QE edges and the QE race would all stay green. Only the reverse order (probes P1 and P2) would turn red.
  - Impact if it regressed: diagnostics only. One stopped-read notice would be lost after a listing refusal, exit 2 would hold, and no figure would be used.
  - Recommended, not required: add P1 and P2 to `test/cli/cap083-qe.test.ts` (a seam that fails only the 3rd listing). This could ride with the batch or go in a follow-up.
- **S83-2 INFO.** `isCountProblem` tells the count problem apart by its message prefix.
  - Mitigations: the prefix is one module constant shared with the message builder, the cap067 pins hold the bytes, and the QE table pins the matcher.
  - If a later FILE_MODIFIED on a bare kind ever reused that prefix, it would only escape the dedupe: it would be over-reported, never hidden.
- **S83-3 INFO.** QE G-1 carried over: `npm test` and the skip registry at b63492f0 are UNKNOWN - verify. Expected: 342 files, 9102 tests, N=0. The batch gate covers this when the QE file merges with the ticket.
