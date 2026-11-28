---
id: 20261128T221816Z-tech-lead-decision-e7a53c3d
kind: decision
by: tech-lead
at: 2026-11-28T22:18:16.288Z
verified_by: 
confidence: high
refs:
  - CAP-054
  - package.json
  - test/build/package-private.test.ts
  - memory-bank/plans/tickets/CAP-054.md
  - NFR-08
  - NFR-09
  - ADR-0001
  - EPIC-001
  - CAP-053
supersedes: 
seal: sha256:da49da429336d649a8c3809a3b9fb68444cdd10390d874c567733c7f5d55b65c
---

Tech Lead plan for CAP-054, interim private flag in package.json (Workflow 04 step 2). Subtask cap-054-tl1. Level: mid. Adapter: grugops-software-engineer-mid. Sum: 2.

Read: memory-bank/plans/tickets/CAP-054.md; cap-001 Security/NFR decision 20261127T232719Z-security-nfr-decision-3a508e9c (item A6: "Recommended, optional now: `"private": true` until O-7 is decided"); cap-001 Tech Lead routing 20261127T233247Z-tech-lead-decision-73c928b7; owner decision 20261128T081349Z-orchestrator-decision-4cacb766 item 2 ("private yes"); BA/PM ticket note 20261128T172906Z-ba-pm-decision-5f2a9df2 (gf-plan8). Context cap-054 held no notes. No Architect question is open; ADR-0001 leaves the publishing channel to O-7, and this flag only holds publishing off until then, so F2 is not 2.

## Base branch
- Cut `grugops/ticket-to-pr-CAP-054` from main at 7b2a5d2. Measured 2026-11-28: the branch does not exist yet; the Orchestrator or engineer cuts it. CAP-001 is merged to main, so the ticket's "stacked on CAP-001" text is out of date (the board note already says so).
- grugops/integration-batch1 points at the same commit as main (7b2a5d2).
- A human decides the PR base.

## Measured facts (main 7b2a5d2)
- package.json has no `private` and no `files` field. Line 3 is `  "version": "0.0.0",`; the file uses 2-space indentation.
- Readers of package.json, by `git grep`: src/cli/commands.ts:46 (reads `version`), test/cli/main.test.ts:10 (reads `version`), test/ci/workflow.test.ts:9 (reads `scripts`), scripts/check-licences.mjs:124 (reads the dependency maps). None reads `private`, so no caller changes.
- vitest.config.ts includes `test/**/*.test.ts`; coverage counts only src/**/*.ts and scripts/**/*.mjs, so a check function local to a test file does not move the 80% line threshold.
- Precedent for a guard test that reads a repo-root config file: test/build/config.test.ts (build guard) and test/ci/workflow.test.ts (reads package.json with readFileSync + JSON.parse + `new URL("../../package.json", import.meta.url)`).
- BA/PM evidence (gf-plan8, npm 11.20.0): `npm pack --dry-run` still runs on a private package; `npm publish --dry-run` exits 0 even when private, so it proves nothing. `npm publish` on a synthetic private package exits 1 with EPRIVATE.
- Whether package-lock.json's root entry records `private`: UNKNOWN - verify. The engineer checks that the lockfile is unchanged after the gate run (T3); if `npm ci` needs a lockfile edit, stop and report, do not run `npm install`.

## Where the change reaches
- Modified: package.json (one added line). New: test/build/package-private.test.ts.
- npm behaviour: `npm publish` is refused (the intended effect). `npm ci`, `npm test`, `npm run build`, `npm pack --dry-run` and the licence check are unaffected by the field.
- CI (CAP-004, merged): runs `npm test`, so the guard runs on every PR with no workflow change.
- No src, lockfile, dependency, workflow, AGENTS.md or docs change.

## In-flight branch conflicts
None. Measured with `git diff --stat main...<branch>`:
- CAP-055 (91bfaad, on main): docs/commands.md, eslint.config.js, src/cli/main.ts, src/core/model/*, test/cli/*, test/core/model/*, test/lint/node-util-ban.test.ts. No package.json, no package-lock.json.
- CAP-056 (71f0e88, on main): eslint.config.js, test/build/src-layout.test.ts, test/lint/no-inline-config.test.ts. Same folder test/build/ but a different file name; no package.json.
- CAP-057 (8879641, on main): docs/commands.md, src/core/book/input-file.ts, src/core/codes.ts, test/core/book/input-file.test.ts, test/core/codes.test.ts. No package.json.
- Later: CAP-053 (Backlog, blocked on O-7) adds a `files` field to package.json. Any merge order rebases cleanly as long as T1 inserts its line after `version`; CAP-053's own author places `files` elsewhere. Removing `private` belongs to the first-publish work, not CAP-053, and must edit the T2 test on purpose.

## Dev tasks
The engineer may deviate and records why. TDD: write T2 first and watch case 1 fail on the unchanged manifest.

T1. package.json (modified).
- Insert exactly one new line after line 3 (`  "version": "0.0.0",`): `  "private": true,` (2-space indent, trailing comma, boolean, not a string).
- Insert it as a middle line, never as the last property: adding it last would edit the previous line's comma and break criterion 1's "adds exactly 1 line and removes none".
- No other field changes, no reordering, no reformatting.

T2. test/build/package-private.test.ts (new).
- Header comment: guards the interim `private: true` (CAP-054, Security/NFR A6 in context cap-001, owner decision 4cacb766 item 2); removing the flag is a deliberate first-publish change under O-7 that also edits this test.
- A function local to the test file, `privateProblems(manifest: unknown): string[]`. It returns [] when `manifest` is a non-null object whose `private` property is strictly `=== true`. Otherwise it returns exactly one string that names the field and the value seen, for example `package.json "private" must be the boolean true, got missing` / `got false` / `got "true"` (JSON.stringify of the value, or `missing` when the key is absent).
- Read the real manifest once: `JSON.parse(readFileSync(fileURLToPath(new URL("../../package.json", import.meta.url)), "utf8"))`, as test/ci/workflow.test.ts does.
- Negative cases build in-memory copies with `structuredClone` of the parsed manifest. Never write, rename or edit the real package.json; no temp files are needed.
- Cases (Given/When/Then):
  1. Given the repository's package.json, when it is parsed and checked, then `privateProblems` returns [] (and `manifest.private` is `true` with `typeof` "boolean").
  2. Given a copy with the `private` key deleted, when checked, then it returns one problem whose text contains `"private"` and `missing`.
  3. Given a copy with `private: false`, when checked, then it returns one problem that contains `"private"` and `false`.
  4. Given a copy with `private: "true"` (the string), when checked, then it returns one problem that contains `"private"` and `"true"`.
- No `npm publish` and no `npm pack` call in the test.

T3. Gate run and evidence (no file).
- From a clean tree: `npm ci --ignore-scripts`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`; each exits 0.
- `npm pack --dry-run --json > /dev/null`; exits 0 (criterion 3; no tarball is written).
- `git diff --numstat main -- package.json` prints `1	0	package.json` (criterion 1).
- `git diff --exit-code main -- package-lock.json` exits 0 (lockfile unchanged; NFR-09 dependencies stay yaml and zod).
- `npx prettier --check package.json test/build/package-private.test.ts` exits 0.
- Record the commands and exit codes in the engineer's note. Never run `npm publish` in any form, not even `--dry-run`, which proves nothing.

## Dropped options
- The `files` allowlist and a packed-file-list test (CAP-053).
- A `publishConfig`, a `prepublishOnly` refusal script, or a CI step that tries to publish.
- A test that runs `npm publish` or asserts EPRIVATE (out of scope; BA/PM's evidence stands).
- A shared helper in test/helpers/ or scripts/ for the check; it stays local to the one test file.
- Extra negative cases beyond the three the ticket names (1, null, a non-object manifest).
- Linting or sorting package.json, or any other manifest tidy-up.

## Never-cut floor
- `private` is the boolean `true`, checked with strict equality, not truthiness.
- The test fails, naming the field, when the flag is missing, false or the string "true".
- Tests never modify the real package.json.
- No `npm publish` by any agent, in a test or in CI (publishing is the prod environment; production_requires_human_confirmation is on).
- No dependency or lockfile change (NFR-09). Synthetic data only.

## Scores
- F1 files touched = 0. Two files: package.json and test/build/package-private.test.ts. No fixture or config file beyond the manifest.
- F2 spec completeness = 0. Exact files, the exact line and its position, and four concrete test cases are named above.
- F3 risk surface = 2. Tags: config (package manifest) and security (the change is the interim remediation of Security/NFR item A6, an NFR-08 privacy control against an accidental public publish). Scoring the tag list honestly; F3 = 1 would give the same level.
- F4 novelty = 0. Precedent: test/ci/workflow.test.ts reads package.json the same way; test/build/config.test.ts is the same guard-test shape.
- F5 test burden = 0. One new unit test file in the unit layer, in-memory copies, no new fixtures, no E2E.
- F6 blast radius = 0. One manifest field that no caller reads (four readers by `git grep`, none reads `private`); no signature or schema change.
- Sum = 2.
- Rules fired: rule 4 (sum 0-3 with F3 not 0 gives mid, never junior); rule 7 (F3 = 2 gives at least mid). Not SPLIT_REQUIRED (size XS, two files). Not In Design (F2 = 0).
- Level: mid. Adapter: grugops-software-engineer-mid.

## Security/NFR review
Triggered. The change is the remediation of a recorded Security/NFR item (A6, interim half) and carries the security tag, and only Security/NFR can mark its own item's interim half closed. Expected scope is narrow: confirm the flag is the boolean true, the guard test's four cases, the unchanged lockfile and dependency set (NFR-09), and record that A6's `files` half stays open with CAP-053. Security/NFR cites BA/PM's EPRIVATE evidence and does not run `npm publish` itself.

## Hand-off
Ticket stays in Ready for Dev. The Orchestrator moves it to In Development and dispatches grugops-software-engineer-mid.
