---
id: 20261128T222909Z-security-nfr-observation-7fa203c8
kind: observation
by: security-nfr
at: 2026-11-28T22:29:09.001Z
verified_by: 
confidence: high
refs:
  - CAP-054
  - CAP-053
  - NFR-08
  - NFR-09
  - package.json
  - package-lock.json
  - test/build/package-private.test.ts
  - 20261127T232719Z-security-nfr-decision-3a508e9c
  - 20261128T221816Z-tech-lead-decision-e7a53c3d
  - 20261128T222611Z-qe-e2e-observation-49bf2c85
  - 20261128T172906Z-ba-pm-decision-5f2a9df2
supersedes: 
seal: sha256:29f9b3ce065243703a5400c161539528bcbe59bba9dc61786f8203c4cd0f4999
---

Security/NFR result for CAP-054 (Workflow 04 step 13), subtask cap-054-sec. Reviewed head 3afe0f3 against base main 7b2a5d2, ASVS L1, block_on high. Short review as scoped by Tech Lead plan 20261128T221816Z-tech-lead-decision-e7a53c3d. Review only: no code, test or ticket change, nothing pushed or merged, npm publish not run in any form.

RESULT: PASS. No required fix. No new accepted risk. The interim half of A6 (context cap-001, 20261127T232719Z-security-nfr-decision-3a508e9c) is CLOSED by this change once it merges. The `files` half of A6 stays OPEN with CAP-053 (owner release-manager, as recorded in A6).

Checkout note: the branch grugops/ticket-to-pr-CAP-054 is checked out in another worktree, so git refused `git switch`. I reviewed it as a detached HEAD at the same commit (`git rev-parse HEAD` = 3afe0f3bc567e70e2b2f6805c23565be7802bf7d). The worktree guard asked for plain separate git commands once; I split them as it asked.

## What I measured (real output, npm 11.20.0, node v26.12.1)
1. The flag is the boolean true. `node -e` on package.json printed `private: boolean true`; `npm pkg get private` printed `true`. No `files` and no `publishConfig` field; the scripts are still lint, typecheck, test and build, with no publish hook.
2. Diff size. `git diff --numstat main...HEAD` printed `1 0 package.json` and `61 0 test/build/package-private.test.ts`. Nothing else changed.
3. The four guard cases. After `npm ci --ignore-scripts` (exit 0, "found 0 vulnerabilities"), `npx vitest run test/build/package-private.test.ts` printed Test Files 1 passed, Tests 4 passed, exit 0. I read the cases: the real manifest (typeof boolean, toBe(true), no problems), then copies with the key removed, set to false and set to the string "true". Each copy gives one problem that names "private". The copies come from structuredClone in memory, and the real package.json is never written. Full `npm test`: 36 files, 866 tests passed, exit 0, coverage lines 98.75%. QE's 7-of-7 mutant kill and break attempts (20261128T222611Z-qe-e2e-observation-49bf2c85) stand; I did not repeat them.
4. NFR-09, dependency set and lockfile unchanged. `git diff --quiet main...HEAD -- package-lock.json` exit 0. Manifest `dependencies` keys are ["yaml","zod"], and the lockfile root `packages[""]` dependency keys are also ["yaml","zod"]. The lockfile root has no `private` key, and npm ci needed no lockfile edit. `git diff --quiet HEAD -- package-lock.json package.json` exit 0 and `git status --porcelain` empty after npm ci, npm test and npm pack.
5. The control holds in npm itself, checked by reading the code, not by running publish. In the installed npm 11.20.0, `node_modules/libnpmpublish/lib/publish.js` (libnpmpublish 11.2.1) begins `publish()` with `if (manifest.private) throw ... { code: 'EPRIVATE' }`. That check is unconditional, and no `--force` bypasses it. `lib/commands/publish.js` also throws EPRIVATE for a private workspace. npm's own check is truthy, and the guard test demands the strict boolean true, so a green guard always means npm refuses. This agrees with BA/PM's measured evidence in gf-plan8 (note 20261128T172906Z-ba-pm-decision-5f2a9df2): `npm publish` of a synthetic private package exits 1 with EPRIVATE, while `npm publish --dry-run` exits 0 and proves nothing. I cite that evidence and did not re-run publish.
6. npm pack still works (criterion 3, CAP-053 depends on it). `npm pack --dry-run --json` exit 0: capdesk-0.0.0.tgz, 1062 entries (.grugops 656, memory-bank 243, test 67, .claude 29, dist 28, src 14, tools 11, others 1 to 2 each), 0 `.git/` entries. That matches QE's count.

## Checklist (L1, filtered to what this change touches)
- V13.4.1 (no source-control metadata shipped): PASS for the current pack list, 0 `.git/` entries (item 6). The flag stops the pack from being published at all.
- V15.2.1 (no known vulnerable components): PASS, `npm ci` reported 0 vulnerabilities, and no dependency changed.
- Authentication, sessions, input validation, rate limits, logging: not touched. The change is one manifest field and one test, and no runtime code reads `private` (Tech Lead's git grep).
- NFR-08 privacy: the target this ticket sets, that npm refuses publishing so 0 `.grugops/` or `memory-bank/` files reach the registry by mistake, is met by item 5.
- compliance_regime is []. The change handles no personal data; it reduces exposure. So there is no Compliance Officer hand-off.

## A6 status
- Interim half (`"private": true` until O-7): CLOSED by CAP-054 at head 3afe0f3, effective on merge to main. A human holds the merge.
- `files` half: OPEN. CAP-053 owns it, blocked on O-7. A6's accepted risk carries on for the files list only: the pack is still 1062 entries, including 656 `.grugops/` context notes that name the owner. It is now reachable only by a deliberate first-publish change that removes `private` and edits the guard test. That change is a human decision under production_requires_human_confirmation.
- The owner of the remaining risk is still release-manager, as named in A6. Nothing new to accept.

## Non-blocking observations (no fix required)
- QE gaps 1 to 3 (a BOM makes the test error without naming the field; the field name is only in the title on the real-file case; JSON.stringify accepts a Boolean object, which JSON.parse cannot produce) leave the control intact. Each one fails closed or cannot happen, so none of them weakens the security control.
- Whether other package managers (pnpm, yarn) also refuse a private package: UNKNOWN - verify. Not measured, and not material: the repository uses npm (package-lock.json) and A6 was about `npm publish`.

## Not run by me
host-protection.js, trace-render.js, state-check.js, emit-verdict. These are the Orchestrator's gate step. No gate stamp from Security/NFR.

Board: the Security/NFR exit to Ready for UAT is allowed by this result. I did not edit the board or the ticket, as the dispatch asked; the Orchestrator records the move.
