---
id: 20261216T171900Z-software-engineer-decision-5578220b
kind: decision
by: software-engineer
at: 2026-12-16T17:19:00.993Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - 9b64e42a
supersedes: 
seal: sha256:ee027234a4a936ee081907dfea734a584067daf99833a425206ac9d6b1115641
---

Review: pass
Commit: 9b64e42ab418dac104a20957fe51a8c47c5c3835

Changes asked for: none.

What I checked
- Diff main...9b64e42a: 2 files, +38, nothing removed. package.json gains three scripts; one new test file. No existing test, vitest.config.ts, .github, dependency or skip-registry row is touched.
- `npm test` is unchanged: `vitest run --coverage`. ci.yml line 47 runs `npm test`; no .github file names a subset script. test-totals-qe.test.ts (pins the string) passes unedited, 17/17.
- Names against behaviour, read from the scripts and vitest.config.ts: light = the root include minus HEAVY_TEST_FILES; heavy = exactly HEAVY_TEST_FILES; changed = uncommitted changes, light project only. The author's P6 and P8 (2a6e9268, 8534d575) agree: 348 + 18 files and 9278 + 120 tests equal the gate's 366 / 9398. I read those notes; I did not rerun the subsets.
- `--project light` comes after `--changed`, so appended arguments cannot be read as the git ref `--changed` takes.
- Skip guard: no script passes `--reporter`, so the root config's reporter list stays. Observed: `GITHUB_ACTIONS=true npx vitest run --project light test/build/test-subset-scripts.test.ts` wrote test-total.json {"total":2}, which only the guard writes. I removed that git-ignored file. For heavy the same follows from the config (reporters are a root option); not observed in a run.
- The new test pins the three exact strings and the project names ["light","heavy"], so a renamed project, an added `--coverage` or `--reporter`, or a lost `--project light` fails. What each project contains is pinned by heavy-files.test.ts (4/4 here). New test 2/2, its eslint exit 0.
- AGENTS.md on main: nothing contradicts the scripts. T1 and T2 forbid `--project`, so a subset cannot count as a gate. Line 84 requires the suite lock for any heavy-file run, which covers `test:heavy`.

Merged tree, grugops/batch-50 at ccccd575 (read with git show, nothing run there)
- The scripts and the new test are identical to 9b64e42a. CAP-154 and CAP-161 keep the project names and order, so the new test's assertions still hold.
- CAP-161: testTimeout 15_000 is set inside project light, so `test:light` and `test:changed` get it; `test:heavy` keeps vitest's 5000 ms default, as in the full run.
- CAP-154: t1Exclude acts on project heavy only. Unset or empty, `test:heavy` runs the whole list. If CAPDESK_T1_EXCLUDE is left exported in a shell, `test:heavy` leaves out the named calibration files, with one stderr line. An invalid value stops all three scripts at config load.

LOW remarks (no change needed for this merge)
- L1, test/build/test-subset-scripts.test.ts:3-5: the comment says AGENTS.md wraps `test:heavy` in the lock. That is not true yet: main's AGENTS.md names none of the three scripts. The two bullets in plan 8dbf9339 are planned for right after the merge (note e1f2f5a1). Until then a bare `npm run test:heavy` takes no lock and prints no warning. Land the bullets promptly; criteria 7 and 9 also rely on them.
- L2, the drafted bullet says `test:heavy` runs "exactly the HEAVY_TEST_FILES files". After CAP-154 that holds only with CAPDESK_T1_EXCLUDE unset. A short addition would fix it; it is owner-signed text, so the owner decides.
- L3, `test:changed` sees uncommitted changes only. After a commit it runs 0 files and exits 0, which can look like a pass. The drafted bullet says so.

Not covered: test:light, test:heavy, test:changed, the full suite and any heavy file were not run by me (task rule). The merged tree was read, not run; the batch gate covers it. The T2 gate result was taken from the board. QE's criteria check and hosted CI are separate.
