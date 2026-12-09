---
id: 20261209T105939Z-software-engineer-observation-21313f4f
kind: observation
by: software-engineer
at: 2026-12-09T10:59:39.179Z
verified_by: 
confidence: high
refs:
  - CAP-053
  - package.json
  - test/build/package-files.test.ts
  - NFR-08
  - NFR-09
  - ADR-0001
supersedes: 
seal: sha256:5830ad7f34af93f273caafa8fb5bf10444fc66b8e76f1ae81651e568f6429e3c
---

CAP-053 implementation, task cap053-dev (mid). Branch grugops/ticket-to-pr-CAP-053 in /tmp/capdesk-cap053, cut from local main 73d4a2b0, head e071e1c647942214d7a758a78d9c4ee67696e876. Not pushed, not merged. Plan: ea2a2180 (context cap-053).

T worked through
- T1: package.json gains `"files": ["dist/", "kit/"]` after `exports` (4 lines added, 0 removed; Prettier clean). `private` untouched (still true), no dependency or lockfile change.
- T2: test/build/package-files.test.ts (new, 178 lines, 5 cases) with test-local packedPaths (`npm pack --dry-run --json --ignore-scripts --no-update-notifier`), packProblems and homePathHits. Cases: (1) real pack inside the allowlist and holds the bin, the exports and all 8 tracked kit/ paths (git ls-files); (2) temp tree with a decoy in each of the 10 named directories plus a root notes.txt packs exactly LICENSE, README.md, dist/index.js, kit/charter.md, package.json; (3) 0 home paths in the real pack; (4) a planted /Users/someone in kit/leak.md is found; (5) a manifest copy adding memory-bank/ fails and names memory-bank/decoy.txt and memory-bank/owner.md. Mutation check: deleting `files` from package.json makes cases 1, 2, 3, 5 fail and the failure text names .agents/, .claude/ and other paths.
- T3: gates and criterion 3 below.
- Existing-test edits: none (git diff 73d4a2b0 HEAD -- test shows 0 removed lines, 1 added file). No skip, retry or global timeout change.

Measurements (criterion 3 sizing rule, CAP-112; single-file run `timeout 300 node --max-old-space-size=4096 vitest run test/build/package-files.test.ts --testTimeout=60000 --reporter=json`, on Node 26.13.0)
- Alone, 5 counted runs, load average start/end 2.6 to 2.74 (under 4): ms per case [real pack / temp tree / home paths real / home path planted / memory-bank]: max 244.4 / 173.7 / 229.7 / 159.9 / 153.1.
- Under load, 24 burners (`timeout 330 node --max-old-space-size=4096 -e 'for(;;){}'`), 3 counted runs, load start/end 20.25/21.68, 22.69/22.95, 23.87/24.28 (all 20 or more; 0 discarded): max 805.4 / 459.9 / 757.4 / 452.6 / 435.8 ms.
- T = max(4 x alone, 2 x load) rounded up to the next 5000: case 1 max(977.6, 1610.8) -> 5000; case 2 max(694.8, 919.8) -> 5000; case 3 max(918.8, 1514.8) -> 5000; case 4 max(639.6, 905.2) -> 5000; case 5 max(612.4, 871.6) -> 5000. So each case declares `{ timeout: 5_000 }`, which equals vitest's default; it is explicit, and the rule gives no larger value. Table kept in a comment above the describe.
- Lock: took /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock with mkdir at 10:23:11Z after waiting in a 60 s loop from 09:48:10Z (under the 90 min cap), owner file written "context cap-053 / software-engineer cap053-dev / pid 4183319". Released by an EXIT trap; lock absent and `pgrep -f 'for\(;;\)'` empty at the end of each script. The burn ran 10:23:22Z to 10:26:10Z. A second script held the lock 10:26:49Z to 10:58:27Z for the gate runs.

Gate results (Node 26.13.0, npm 11.20.0, head e071e1c, worktree after `npm ci`; no burn, residual load 15.86 at the start of the gate run from the burn just ended, 2.40 at its end)
- Gate-form run (AGENTS.md "Gate test run", no filter): exit 0, 323 test files, 8804 tests, 8804 passed, 0 failed; skipped count N = 0 (numPendingTests 0 + numTodoTests 0); `skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0 "No findings."; 10:26:49Z to 10:43:03Z; coverage statements 98.16%, branches 94.69%, functions 98.94%, lines 98.69%.
- `npm test` alone: exit 0, 323 files, 8804 tests passed; 10:43:03Z to 10:58:26Z.
- `npm run lint` 0, `npm run typecheck` 0, `npx prettier --check package.json test/build/package-files.test.ts` 0, `node scripts/check-licences.mjs` 0.
- Base counts not re-run (UNKNOWN - verify); the branch adds 1 file and 5 tests.
- An earlier gate attempt was started at 10:26:10Z and stopped about 6 s in, so the declared timeouts could change before the real gate. The orphaned vitest it left ran about 10 s without the lock and was then killed; the lock had been released by the trap. Only the second run counts.

Criterion 3 by hand (Node 26.13.0 installed with `nvm install 26.13.0`, checksum matched; npm 11.20.0): `npm pack --pack-destination <scratch>` gave capdesk-0.0.0.tgz, 105 files (96 under dist/, 8 under kit/, package.json; 0 README, 0 licence file, 0 other). Installed into an empty `npm init -y` directory (`npm install <tgz> --prefer-offline`, added 3 packages): `npx capdesk --version` exit 0 printing 0.0.0 (package.json version 0.0.0); a script `import * as m from "capdesk"` succeeded, exit 0 (the library entry is `export {}` today, 0 exports).

Diff checks (base 73d4a2b0)
- `git diff --stat 73d4a2b0 HEAD`: package.json +4, test/build/package-files.test.ts +178 (new); 2 files, 182 insertions, 0 deletions.
- `git diff 73d4a2b0 HEAD -- src vitest.config.ts .github package-lock.json`: empty. `private` line unchanged. `git diff -- test`: 0 removed lines.

Deviations from the plan: none in scope. Small choices: the kit/ expectation reads `git ls-files -z kit` in the repository root (needs git, as other suite tests do); the root README/licence allow pattern is /^(README|LICEN[CS]E)(\.[A-Za-z0-9]+)?$/i.

Findings for the owner and Security/NFR: (a) the repository root has no README and no LICENSE file, although package.json declares FSL-1.1-MIT, so the packed tarball carries no licence text; licence and README authoring is out of scope (FEAT-038, human-owned) but belongs before the first publish. (b) The new test is the criterion 1 and 2 guard only for dist/ and kit/ as built today; a home path inside a future kit file fails case 3. (c) node 26.13.0 was installed under ~/.nvm by this run.

Not checked: macOS and the hosted CI runner (timings and npm version there); Windows paths; `npm pack` on a non-private copy; a first-publish run (out of scope, `private` stays true).
