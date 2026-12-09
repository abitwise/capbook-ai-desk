---
id: 20261209T094350Z-tech-lead-decision-ea2a2180
kind: decision
by: tech-lead
at: 2026-12-09T09:43:50.879Z
verified_by: 
confidence: high
refs:
  - CAP-053
  - package.json
  - test/build/package-files.test.ts
  - memory-bank/plans/tickets/CAP-053.md
  - NFR-08
  - NFR-09
  - ADR-0001
  - ADR-0016
  - EPIC-008
  - CAP-054
  - O-7
  - 20261209T092005Z-ba-pm-decision-9ac2cc26
  - 20261209T091657Z-orchestrator-decision-a8403e92
  - 20261208T135310Z-qe-e2e-decision-10a6052a
supersedes: 
seal: sha256:004a381f68ef44293f6e745f160d8187f45b57e8f4eb46fca22e2d4631f096f7
---

Tech Lead plan for CAP-053, the package.json `files` allowlist and a test that pins the packed file list (Workflow 04 step 2). Subtask cap053-tl. Level: mid. Adapter: grugops-software-engineer-mid. Sum: 5.

Read: memory-bank/plans/tickets/CAP-053.md; BA/PM decision 20261209T092005Z-ba-pm-decision-9ac2cc26 (context owner-q1q2-ba, DoR PASS); Orchestrator decision 20261209T091657Z-orchestrator-decision-a8403e92 (context cap-135, owner Q2 "keep private": `"private": true` stays, O-7 open, allowlist independent of O-7); QE decision 20261208T135310Z-qe-e2e-decision-10a6052a (context cap-130, pack count 3652 before build and 3748 after, 0 under node_modules); CAP-054 ticket and its plan 20261128T221816Z-tech-lead-decision-e7a53c3d (context cap-054). ADR-0001 row "Package layout" fixes what ships: `bin` and `exports` under dist/, and kit/ inside the package. No Architect question is open, so F2 is not 2. No cited note carries `Needs-human:`.

## Base branch
- Cut `grugops/ticket-to-pr-CAP-053` in worktree `/tmp/capdesk-cap053` from local `main` at dispatch time, at 73d4a2b0 or later. Measured 2026-12-09: local main is 73d4a2b0; `git diff 6c7a22b6 73d4a2b0` outside memory-bank/ and .grugops/ is empty, so 73d4a2b0 carries the same code as 6c7a22b6.
- Batch 42 (grugops/integration-batch-42 at 833c48f1, merge base 73d4a2b0) changes 22 files, all under test/cli/ and test/core/ (declared timeouts, CAP-135 and CAP-131). None is under test/build/, and it touches no package.json, package-lock.json, vitest.config.ts, test/helpers/ or kit/ file. So it does not reach the pack test's area. If batch 42 has fast-forwarded main by dispatch, cut from that tip; if not, 73d4a2b0. Either base gives the same plan.
- The branch does not exist yet. A human decides the PR base.

## Measured facts (main 73d4a2b0)
- package.json has `private: true`, `bin.capdesk` = `dist/cli/index.js`, `exports["."]` = `./dist/index.d.ts` (types) and `./dist/index.js`, and no `files` field. Lines 14-19 are the `exports` block (line 19 is `  },`); line 20 opens `scripts`.
- The repository root holds no README and no LICENSE or LICENCE file. kit/ holds 8 tracked files (charter, 1 preset with 2 files, 5 roles).
- `npm pack --dry-run --json --ignore-scripts` (npm 11.20.0) on a `git archive main` export without dist/: 3749 entries. The same export with `"files": ["dist/", "kit/"]`, stub dist/index.js, dist/index.d.ts and dist/cli/index.js, and an empty README.md and LICENSE.md: exactly 14 paths (the 2 root docs, the 3 dist stubs, the 8 kit files and package.json), 0.15 s.
- A temp tree with `files` of `["dist/", "kit/", "memory-bank/"]` and a decoy file in each of .claude, .grugops, .github, memory-bank, test, evals, scripts, tools, src, coverage, plus AGENTS.md and .npmrc, packs exactly dist/cli/a.md, kit/a.md, memory-bank/a.md and package.json. `--no-update-notifier` is accepted. A missing bin target does not fail the pack.
- vitest.config.ts globalSetup runs test/helpers/build-dist.ts, which builds dist/ in the repository before any test. So the pack test always sees a built dist/ in both `npm test` and CI's unit step (which runs before CI's build step).
- tsconfig.build.json emits no source maps. `git grep -E "/home/|/Users/" main -- src kit` finds nothing.
- Readers of package.json (`git grep`): src/cli/commands.ts:819 (version), test/cli/main.test.ts:10 (version), test/ci/workflow.test.ts:9 (scripts), test/build/test-totals-qe.test.ts:73 (scripts.test), test/build/package-private.test.ts:21 (private), scripts/check-licences.mjs:124 (dependency maps). None reads `files`; none changes.
- No test spawns `npm` today. Precedents: test/build/package-private.test.ts (reads the real manifest via `new URL("../../package.json", import.meta.url)`), test/build/test-totals-qe.test.ts (execFileSync of a child, git), test/build/no-js-emit-qe.test.ts (temp dir with its own package.json).
- vitest's per-test default is 5000 ms; no global testTimeout is set. Node on this host: v26.12.1 (default) and v26.14.0 under nvm; 26.13.0 is not installed (QE cap-130 says the same).

## Where the change reaches
- Modified: package.json (the `files` field). New: test/build/package-files.test.ts.
- npm behaviour: only `npm pack` and a future `npm publish` see `files`. `npm ci`, `npm test`, `npm run build`, lint, typecheck and the licence check are unaffected. `private: true` stays, so publishing stays refused.
- CI (CAP-004): runs `npm test`, so the new test runs on both legs with no workflow change.
- No src, kit, lockfile, dependency, workflow, vitest.config.ts, AGENTS.md or docs change.

## In-flight branch conflicts
- Batch 42 (CAP-135, CAP-131): disjoint, see Base branch.
- CAP-137 (Ready): test/cli/compute.test.ts, test/cli/out-of-band-read.test.ts, test/cli/cap105-hints.test.ts. Disjoint.

## Existing-test edits
None. test/build/package-private.test.ts stays as it is (`private` is not touched). No existing test reads `files` or asserts the manifest's key set. No declared edit, so no owner name is needed for test edits.

## Security/NFR lane
Triggered. The change decides what ships in the package (NFR-08 privacy: owner name and local paths under .grugops/ and memory-bank/), and it closes the `files` half of Security/NFR item A6 (context cap-001, 20261127T232719Z-security-nfr-decision-3a508e9c). CAP-054 closed the interim half and went In Security/NFR (PASS). Same path here.

## Dev tasks
The engineer may deviate and records why. TDD: write T2 first and watch case 1 fail on the unchanged manifest (the real pack lists memory-bank/ and the rest).

T1. package.json (modified).
- Insert a `files` field after the `exports` block and before `scripts`, Prettier's package.json form, so the diff adds 4 lines and removes 0:
  `"files": [` / `"dist/",` / `"kit/"` / `],` (2-space indent).
- No other field changes. `private` stays `true`. No `prepack`, `prepublishOnly` or `publishConfig`.

T2. test/build/package-files.test.ts (new).
- Header comment: pins the packed file list (CAP-053; Security/NFR A6 in context cap-001; ADR-0001 package layout). The allowlist is package.json, root README and licence files, dist/ and kit/. Adding an entry is a criterion change on CAP-053, never a silent widening. `private: true` is guarded by package-private.test.ts.
- Test-local helpers, no shared module:
  - `packedPaths(dir: string): string[]` runs `execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts", "--no-update-notifier"], { cwd: dir, encoding: "utf8", timeout: <kill>, killSignal: "SIGKILL" })`, parses stdout and returns `files[].path` of the one entry, sorted. Parse failure or not exactly one entry throws with the stdout text.
  - `packProblems(paths: string[]): string[]` returns one problem per path that is not `package.json`, not a root `README` or `LICENSE`/`LICENCE` file (optional extension, case-insensitive), and not under `dist/` or `kit/`. Each problem names the path, for example `packed path outside the allowlist: memory-bank/notes.md`.
  - `homePathHits(dir: string, paths: string[]): string[]` reads each packed file and returns the paths whose text matches an absolute home path: `/home/` or `/Users/` followed by a name character (`/\/(home|Users)\/[A-Za-z0-9._-]/`).
- Temp trees: `mkdtempSync(join(tmpdir(), "capdesk-pack-"))`, removed with `rmSync(..., { recursive: true, force: true })` in a finally or afterEach. Their package.json is a structuredClone of the real manifest written as JSON, so they follow the real `files` field. Never write, rename or edit the real package.json, dist/ or kit/.
- Cases (Given/When/Then):
  1. (criterion 1) Given the repository with dist/ built by globalSetup, when `npm pack --dry-run --json` lists it, then `packProblems` returns []; and the list holds `package.json`, `dist/cli/index.js` (the `bin`), `dist/index.js` and `dist/index.d.ts` (the `exports`), and every path of `git ls-files -z -- kit`.
  2. (criterion 1, decoys) Given a temp tree with the real manifest, stubs at dist/index.js, dist/index.d.ts, dist/cli/index.js, a kit/a.md, a README.md, a LICENSE, and one decoy file under each of .claude, .grugops, .github, memory-bank, test, evals, scripts, tools, src and coverage, plus AGENTS.md and CLAUDE.md at the root, when it is packed, then the list equals exactly LICENSE, README.md, the 3 dist stubs, kit/a.md and package.json (sorted), with 0 paths under any of the 10 named directories.
  3. (criterion 2) Given the repository's packed paths from case 1, when `homePathHits` reads them, then it returns [].
  4. (criterion 2, the check is not vacuous) Given a temp tree with the real manifest and kit/a.md holding `see /Users/someone/book`, and kit/b.md holding `/home/` with no name after it, when packed and searched, then `homePathHits` returns exactly ["kit/a.md"].
  5. (criterion 4) Given a temp tree whose manifest copy has `files` plus `"memory-bank/"` and a file memory-bank/notes.md, when packed and checked, then `packProblems` returns exactly 1 problem and it contains `memory-bank/notes.md`.
- Timeouts: every case that spawns npm declares `{ timeout: T }` in the options form the suite uses (as in test/cli/approval-qe.test.ts). T follows the CAP-112 criterion 3 rule (4 x max alone, 2 x max under load, rounded up to 5000, at least 10000, at most 60000), measured alone 5 times and in the gate run, recorded in the engineer note. These are new tests, so the ADR-0001 gf-arch72 owner sign-off for merged tests does not apply. The execFileSync kill timer stays below T.
- No `npm publish` in any form, no non-dry `npm pack` in the test, no network.

T3. Gate run and evidence (no file).
- From a clean tree: `npm ci --ignore-scripts`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`; each exits 0. Then the AGENTS.md "Gate test run" form under the shared suite lock with N = 0 and `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count "$N"` exit 0. Record test-file and test counts: base + 1 file, + 5 tests.
- `git diff --numstat <base> -- package.json` prints `4	0	package.json`. `git diff --exit-code <base> -- package-lock.json` exits 0 (NFR-09: dependencies stay yaml and zod).
- `npx prettier --check package.json test/build/package-files.test.ts` exits 0.
- Record `npm pack --dry-run --json --ignore-scripts` after `npm run build`: the entry count and every path (expected: package.json, dist/**, the 8 kit files).
- Criterion 3 by hand, outside the repository: `npm pack --ignore-scripts --pack-destination <scratch>`; in an empty `<scratch>/install` run `npm init -y` and `npm install <scratch>/capdesk-0.0.0.tgz --ignore-scripts`; then `npx capdesk --version` exits 0 and prints 0.0.0, and `node --input-type=module -e 'await import("capdesk")'` exits 0. Run it on Node 26.13.0 (`nvm install 26.13.0` is a user-local runtime install, no repo change). If 26.13.0 cannot be had, run on 26.14.0 and record 26.13.0 as `UNKNOWN - verify` for QE; never report a substitute as 26.13.0. Also record criterion 2 on the real tarball: `tar -xzOf <tgz> | grep -c -E '/(home|Users)/[A-Za-z0-9._-]'` prints 0. Record Node and npm versions and exit codes in the PR. Remove the scratch tarball and install dir afterwards.
- Bounds: probes under `timeout 300`, node with `--max-old-space-size=4096`, nothing left in the background.

## Dropped options
`publishConfig`, `prepack`/`prepublishOnly` scripts (for example a clean build before pack), an `.npmignore`, removing or editing `private`, `npm publish` in any form, adapter templates or any O-7 entry (each is a later criterion change), README/LICENSE authoring (FEAT-038), a shared test helper module, a CI step for criterion 3, a cross-check of the allowlist against ADR-0001 text, Windows `npm.cmd` handling (Windows is not a CI target, ADR-0016).

## Floor
The test fails and names every path outside the allowlist; the real package.json, dist/ and kit/ are never written by the test; 0 paths under .claude, .grugops, .github, memory-bank, test, evals, scripts, tools, src, coverage; 0 absolute home paths in packed files; `private: true` unchanged; no dependency or lockfile change (NFR-09); no network in the test; no skip, `.only`, `skipIf` or filter.

## Observation for the first-publish work (O-7, not this ticket)
tsc never cleans dist/, so a stale file left by a deleted source would be packed (it still sits under the allowlisted dist/). A clean build before publish belongs to the first-publish work.

## Complexity score (rubric)
- F1 files touched = 0. Two files: package.json, test/build/package-files.test.ts. Temp trees are built at run time; no fixture file is committed.
- F2 spec completeness = 0. Exact files, the exact `files` value and position, the helpers and 5 Given/When/Then cases are named.
- F3 risk surface = 2. Tags: security/privacy (NFR-08, Security/NFR A6: what ships to every installer), config (package.json).
- F4 novelty = 1. New mix of known patterns: manifest read (package-private.test.ts), child process (test-totals-qe.test.ts), temp package dir (no-js-emit-qe.test.ts). No test spawns npm yet.
- F5 test burden = 2. New unit tests in one layer, plus run-time temp-tree fixtures and criterion 3, an install-and-run check of the real tarball (E2E shape, by hand).
- F6 blast radius = 0. Nothing reads `files`; only `npm pack` and `npm publish` see it; 0 callers change.
- Sum 5. Rule 5 (4-7 gives mid); rule 7 (F3 = 2 gives at least mid) also holds. Level mid, adapter grugops-software-engineer-mid. Not XL, one PR.

## Board
CAP-053 Ready -> Ready for Dev (Ready for Dev 1/6, Ready 2/8). Next: the Orchestrator dispatches grugops-software-engineer-mid when the suite lock is free; then QE, then Security/NFR.
