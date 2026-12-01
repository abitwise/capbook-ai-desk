---
id: 20261201T063338Z-tech-lead-decision-ae97ffd7
kind: decision
by: tech-lead
at: 2026-12-01T06:33:38.504Z
verified_by: 
confidence: high
refs:
  - CAP-109
  - CAP-102
  - ADR-0016
supersedes: 
seal: sha256:1e7d02393124fa652ae46bd99de0f4af9a372e5e9f396bf4c5d630f7496b4ade
---

Tech Lead plan, CAP-109, subtask cap-tl-batch2, 2026-12-01. Planned against local main = origin/main 7b4d95b (integration batch 29, owner push recorded in note d281df06), read only with `git show` / `git grep` / `git diff`. The suite was not run and no probe was run. Inputs: the ticket (BA/PM gf-plan76), QE note 64baf742 and Security/NFR note 21c07b81 (context `cap-102`), as the ticket cites them. No Architect note applies: the change is test and CI-test infrastructure and needs no design.

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 2. Rule fired: mapping 4 (sum 0-3 with F3 = 1 gives mid, not junior). Not XL, one PR. F2 = 0, so it can be dispatched. Size XS kept. **Part C is DROPPED** (see Part C). DoR: PASS, nothing blocks.

## Measured on the base (7b4d95b)
- `git diff e84e87e 7b4d95b` is empty for `.github/workflows/ci.yml`, `.gitignore`, `test/build/test-totals-ci.test.ts`, `test/ci/workflow-hardening.test.ts`, `test/build/test-totals-qe.test.ts` and `test/build/no-empty-registration.test.ts`. So the ticket's e84e87e values are the base values:
  - B-i: `jobs.totals.steps[uses^=actions/setup-node].with` = `{ "node-version": "24.11.0" }`.
  - B-ii: `jobs.gates.steps[uses^=actions/upload-artifact].with` = `{ name: "test-total-${{ matrix.node }}-${{ matrix.os }}", path: "test-total.json", "if-no-files-found": "error", "retention-days": 1, overwrite: true }`.
- `.gitignore` at the base holds 3 lines: `node_modules/`, `dist/`, `coverage/`. Nothing ignores `test-total.json`.
- `test/helpers/skip-guard.ts` writes `test-total.json` in the vitest config root only when `GITHUB_ACTIONS=true`, so a local copy appears only when someone runs the suite with that variable set. `TOTAL_FILE = "test-total.json"` is exported by `scripts/check-test-totals.mjs`.
- `test/build/test-totals-ci.test.ts` already defines `upload` (the gates upload step), `totalSteps` and `uses()` at module level, imports `fileURLToPath`, and already holds the string literal `"test-total-${{ matrix.node }}-${{ matrix.os }}"`, which lint accepts. So the new cases need no new helper.
- Open branches: only `grugops/ticket-to-pr-CAP-010` is ahead of main, and it touches none of the files planned here (checked with `git diff <merge-base> <branch>` on each `grugops/ticket-to-pr-*` branch).
- Security S8 (the first CI run after the owner's push of CAP-102): its outcome is not recorded in any note I read, so it is `UNKNOWN - verify`. It does not block. B-ii pins the base text. If a later ticket changes the upload step, it updates the pin in the same PR (R-109-1).

## Scores
- F1 files = 0. 2 files: `.gitignore` and `test/build/test-totals-ci.test.ts`.
- F2 spec = 0. Exact lines, values, test cases and mutations are named below.
- F3 risk = 1. Tag: config (`.gitignore`; pins on the CI workflow config). Test integrity is not tagged because no existing assertion moves (B3 additive-only, checked with numstat). If one has to move, it goes to the owner and this plan is void.
- F4 novelty = 0. Precedents: the "inputs are exactly the planned ones" `toEqual` in `test/ci/workflow-hardening.test.ts`, the step lookup by `uses` prefix in `test-totals-ci.test.ts`, and a git child in a test (`git ls-files`, `test-totals-qe.test.ts`).
- F5 tests = 1. New tests in one layer: static reads of the YAML and one git child. No fixtures.
- F6 blast = 0. A test file and one ignore line. No callers, no `src`, `scripts` or `ci.yml` change.
- Sum 2, so mid (rule 4: F3 = 1 rules out junior).

## Part C: dropped (Tech Lead's call, ticket Split rule)
- Why: G1 is LOW and has 0 instances in `test/`. Security accepted it with review grep RG1 and made the guard optional "the next time that file is touched". A and B do not touch `no-empty-registration.test.ts`. A new pattern set would add regex design that the ticket marks `UNKNOWN - verify`, plus a false-positive risk in `test/` (R-109-2). It would also move the ticket from XS to S, all for a gap the review grep already catches.
- Effect: criteria C1 to C4 fall away. A and B are unchanged. G1 stays accepted at LOW with RG1. BA/PM records the drop in Board notes (Split rule).

## Dev tasks (ordered)
- T0. Base: local main at cut time; record its SHA in the engineer note. Branch `grugops/ticket-to-pr-CAP-109`. If `ci.yml` differs from 7b4d95b at cut time, the base wins: re-read B-i and B-ii from the base and record the difference.
- T1 (red first, commit 1). `test/build/test-totals-ci.test.ts`: append ONE new top-level `describe` at the end of the file, for example `describe("CAP-109: the total stays out of git and the totals wiring is pinned exactly", ...)`. Add ONE new import line `import { spawnSync } from "node:child_process";` above the existing imports. Do not edit an existing import line: 0 deleted lines, and nothing added inside an existing literal or body. Three new `it` cases:
  - A2 "test-total.json is ignored by the repo's .gitignore at the root and at depth". `const repoRoot = fileURLToPath(new URL("../../", import.meta.url));`. For each path of `["test-total.json", "test/build/test-total.json"]`, run `spawnSync("git", ["check-ignore", "--no-index", "-v", "--", p], { cwd: repoRoot, encoding: "utf8" })`. Expect `status` 0 and `stdout` to start with `.gitignore:`. The `-v` source check keeps a global `core.excludesFile` or `.git/info/exclude` from making it pass. `--no-index` keeps A2 a pattern check, separate from A3's tracked check.
    - Given the base `.gitignore` (no entry), when it runs, then it fails (exit 1, empty stdout).
    - Given the branch, then it passes.
  - B-i "the totals job's setup-node inputs are exactly the planned ones". `const setup = totalSteps.find((s) => uses(s) === "actions/setup-node");` then `expect(setup?.["with"]).toEqual({ "node-version": "24.11.0" });`. Given the base `ci.yml`, it passes (a guard).
  - B-ii "the upload step's inputs are exactly the planned ones". `expect(upload?.["with"]).toEqual({ name: "test-total-${{ matrix.node }}-${{ matrix.os }}", path: "test-total.json", "if-no-files-found": "error", "retention-days": 1, overwrite: true });`. Use the literal `"test-total.json"`, an exact pin, not `TOTAL_FILE`. Given the base, it passes (a guard). `retention-days` compares as the number 1 and `overwrite` as the boolean true.
  - Run `npx vitest run test/build/test-totals-ci.test.ts`: 1 failed (A2), the others passed. Record the counts. Commit.
- T2 (commit 2). `.gitignore`: append `# CAP-102 G5: the skip guard's CI total (test/helpers/skip-guard.ts)` and `test-total.json` (no slash, so it matches at any depth). No other line changes. A1: `git check-ignore -q test-total.json` and `git check-ignore -q test/build/test-total.json` each exit 0. Run the file again: all green. Commit.
- T3 (mutations; each a temporary, uncommitted edit, then `git checkout -- .github/workflows/ci.yml .gitignore` and a clean `git status`). Run `npx vitest run test/build/test-totals-ci.test.ts` under `timeout 300` and record the new case's red line for each:
  - A2: delete the `test-total.json` line from `.gitignore`. Expect A2 red.
  - B1 (3), totals setup-node `with`: add `cache: npm`; add `check-latest: true`; set `node-version: "24.x"`. Expect B-i red for each.
  - B2 (4), upload `with`: remove `retention-days`; set `retention-days: 90`; add `include-hidden-files: true`; add `compression-level: 0`. Expect B-ii red for each.
  - Other existing cases may also go red under a mutation. Record them, but the criterion is the new case's red.
- T4 (checks). A3: `test/build/test-totals-qe.test.ts` has 0 lines edited, and `git ls-files -- test-total.json '**/test-total.json'` lists nothing. B3: `git diff --numstat <base> -- test/ci/workflow-hardening.test.ts test/build/test-totals-ci.test.ts test/ci/workflow.test.ts` shows 0 deleted lines, and only `test-totals-ci.test.ts` shows any added line. D1 gates: `npm run lint` (or `npx eslint . --ignore-pattern '.claude/'` in a checkout with worktrees), `npm run typecheck`, `npm run build`, `npm test`, the gate-form run per AGENTS.md (N = 0, no guard line), and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`. Also check `git diff <base> -- src scripts .github package.json vitest.config.ts` is empty. The PR says A2 is red first and that B-i and B-ii are guards, with their red shown by the T3 mutations.

## Scope, dropped, floor
- Scope: Parts A and B as the ticket states them.
- Dropped:
  - Part C (above);
  - a new test file (the existing file already holds the helpers);
  - placing B in `workflow-hardening.test.ts` (it reads only the gates job);
  - turning the per-key upload checks into one object check (that edits an existing assertion, which is out of scope);
  - the download step's exact `with` (nobody asked);
  - pinning D-texts beyond the three cases;
  - a `.gitignore`-text read instead of `git check-ignore`.
- Floor:
  - no existing `it`, `expect`, constant, helper or import line changes;
  - no skip, todo, only, runIf, skipIf or retry, and no registry row;
  - every mutation is reverted, with a clean `git status` recorded;
  - `ci.yml`, `src/`, `scripts/` and `test/helpers/skip-guard.ts` are untouched;
  - every probe runs under `timeout 300` with `node --max-old-space-size=4096`.

## Risks
- R1: A2 depends on `git` on PATH in the test environment. The precedent is `test-totals-qe.test.ts` (`git ls-files`), so it is not new.
- R2 (R-109-3, `UNKNOWN - verify`): whether `actions/upload-artifact` honours `.gitignore` when it reads `path`. The expectation is no: it globs the disk. The proof is the first CI run after this merges: 5 records and the totals job green. If it does honour it, `if-no-files-found: error` fails closed. BA/PM records the result.
- R3 (R-109-1): the exact pins add friction to a legitimate CI edit. That is intended: the same PR updates the pin.
- R4: S8's outcome is not recorded. If the owner's first CI run forces a `ci.yml` change before this branch is cut, T0 re-reads the values.

## Owner items
None. No existing assertion moves. Part C is dropped, so there is no owner-gated array edit.

## Definition of Ready
PASS:
- the dependency (CAP-102) is on origin/main 7b4d95b, and the base values were re-read and match the ticket;
- no open branch overlaps these files;
- the acceptance criteria are measurable: A1 to A3, B1 to B3 and D1, with C1 to C4 dropped;
- nothing blocks the start.
