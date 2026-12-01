---
id: 20261201T064517Z-software-engineer-decision-d8d2cfe6
kind: decision
by: software-engineer
at: 2026-12-01T06:45:17.629Z
verified_by: 
confidence: high
refs:
  - CAP-109
  - CAP-102
supersedes: 
seal: sha256:5f9acd9827c75fd45d01321f91793881bc50894519852024264f7461995730e2
---

CAP-109 implemented (Parts A and B; Part C dropped, G1 stays LOW with RG1). Status: DONE, ready for review.

Branch grugops/ticket-to-pr-CAP-109, base 7b4d95b (local main = origin/main), head 687054b.
Commits:
- aab0b77 test(CAP-109): the new describe, red on A2 only.
- 687054b chore(CAP-109): .gitignore comment line plus `test-total.json`.

Files: `.gitignore` (+2, a comment and the entry) and `test/build/test-totals-ci.test.ts` (+38, 0 deleted: one new `spawnSync` import line and one new describe at the end, 4 new cases). `git diff <base> -- src scripts .github package.json vitest.config.ts` is empty. Numstat vs base for workflow-hardening, workflow.test and test-totals-qe: no diff. No skip, todo, only or registry row.

Red then green (D1):
- Commit aab0b77, `vitest run test/build/test-totals-ci.test.ts`: 2 failed, 10 passed (12). The two reds are A2 (`git check-ignore --no-index -v` exit 1 for test-total.json and test/build/test-total.json). B-i and B-ii are green guards on the base ci.yml.
- Commit 687054b: test-totals-ci + test-totals-qe, 29 passed (29). `git check-ignore -v` lists both paths as `.gitignore:5:test-total.json`. `git ls-files -- test-total.json '**/test-total.json'` lists nothing (A3, test-totals-qe unedited).

Mutations (each temporary, ci.yml or .gitignore restored; `git status` clean after). Run of test-totals-ci.test.ts + test/ci, 31 tests, each: exactly 1 failed, 30 passed.
- M1 totals setup-node + `cache: npm`: red "the totals job's setup-node step takes exactly node-version 24.11.0 (S6)".
- M2 totals setup-node + `check-latest: true`: same test red.
- M3 totals `node-version: "24.x"`: same test red.
- M4 upload without `retention-days`: red "the upload step takes exactly its five planned inputs (G8)".
- M5 `retention-days: 90`: same test red.
- M6 upload + `include-hidden-files: true`: same test red.
- M7 upload + `compression-level: 0`: same test red.
- M8 (A2) the `test-total.json` line deleted from .gitignore: 2 failed (both A2 cases), 27 passed of 29 (test-totals-qe still green).
Script: scratchpad dev109-mutate.mjs (restores ci.yml in a finally).

B-i and B-ii values on 7b4d95b matched e84e87e (`{ "node-version": "24.11.0" }`; the five-key upload object). Pins use `toEqual`, so `retention-days: 1` (number) and `overwrite: true` (boolean) compare types.

Gate at head 687054b (non-root):
- npm ci, lint, typecheck, build, check-licences: all clean, exit 0.
- Full vitest (CAP-099 form, under the suite lock, waited 240 s for cap-111-dev): exit 0, 256 files, 7703 passed, 0 failed, 0 pending, 0 todo; N = 0. skip-integrity `--skip-count 0`: "No findings", exit 0. Coverage 98.26 / 94.74 / 99.48 / 98.78.
- `npm test` alone: exit 0, 256 files, 7703 passed.
- Lock released by the EXIT trap.

Deviations from the plan: none. A2 uses `git check-ignore --no-index -v -- <p>` as planned, via `it.each` over the two paths (so 2 cases, not 1). Prettier reformatted the new block; it is formatting only inside new lines.

Not checked: whether actions/upload-artifact still uploads the gitignored `test-total.json` (UNKNOWN - verify; the first CI run after merge shows it, and `if-no-files-found: error` fails closed). S8 outcome unknown. Only the Linux leg was run locally, not the macOS or Node 26 legs.
