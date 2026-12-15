---
id: 20261214T231515Z-qe-e2e-observation-3d67a7cf
kind: observation
by: qe-e2e
at: 2026-12-14T23:15:15.432Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 97cda017
  - 7ea2a147
supersedes: 
seal: sha256:b2c911446cdc0ab4ec0e09bc96d68e8c0b9917d409403a5164b0d9c45917e276
---

CAP-154 QE (cap154-qe): commands run and results. Subject: branch grugops/ticket-to-pr-CAP-154 at 97cda017. QE worktree /tmp/capdesk-cap154-qe on branch grugops/qe-CAP-154 (from 97cda017, `taskset -c 1 npm ci`). Every vitest run was a light single file (or the pair gate-tier + gate-tier-qe) under `taskset -c 1 timeout -s KILL 300 node node_modules/vitest/vitest.mjs run <file> --maxWorkers=1`, no --coverage. No heavy file, no full suite, and the suite lock was not touched. Node v26.14.0, vitest 5.1.2.

## 1. Selector on the real tree (throwaway detached worktree /tmp/capdesk-cap154-qe-x, now removed)
Each scenario reset the worktree to 97cda017, made one commit, and ran `node scripts/gate-tier.mjs --base <97cda017 or the stated base>`. Script: /tmp/claude-1000/s/316987055407/scratchpad/scen.sh.
- S01 empty diff: run none (all 5 excluded). S02 docs/** + memory-bank/** only: run none. S03 src/cli/main.ts only: run none.
- S04 yaml.ts, S05 escape.ts: all 5 run. S06 positions/version.ts: exactly p4b and p4b-children. S07 test/helpers/book.ts: exactly p4b-children.
- S08/S09/S10 each of the 8 fixed paths, edited, deleted and renamed (git mv): all 5 run in every case. (A deleted or renamed scripts/gate-tier.mjs cannot run; the gate text already says such a tree is T2.)
- S11 rename escape.ts to escape2.ts with importers updated: all 5 run. S12 delete escape.ts, importer unchanged: all 5 run, fail-closed `yaml.ts: unresolved import ./escape.js`.
- S13 a new module imported from yaml.ts (in base), edited in the ticket: all 5 run (criterion 3 on the real tree).
- S14 a closure member named with a space and a non-ASCII letter, edited: all 5 run.
- S16 a merge commit that brings in a yaml.ts change from a side branch: all 5 run. S17 the ticket merged an advanced base and its own change is docs-only: run none (correct, three-dot). S18 base advanced with a yaml.ts change, ticket not rebased, docs-only: run none (by design).
- S19 dirty tracked file, S20 staged-only change: all 5 run, `tracked files are dirty`.
- S23 git not on PATH: all 5 run (reason text says `base does not resolve: <base>`, see gaps).
- S24 bad bases: `no-such-ref`, `--output=<path>` (no file was written, no argument injection), `<sha>..HEAD`: all fail closed. `--base ''` is a usage error, exit 2.
- S25 run from the `src/` subdirectory: all 5 run, `not at HEAD` (fail closed).
- **Fail-open scenarios (all 5 excluded although a calibration input changed):** S15 symlinked closure member, target edited; S21 `git update-index --assume-unchanged` hides a dirty yaml.ts; S22 an untracked `src/core/model/escape.js` beside escape.ts; S26 compact `import{z}from"./qe-z.js"` in escape.ts, target edited; S27 `import ("./qe-w.js")` with a space, target edited; S28 `createRequire(import.meta.url)("./qe-r.cjs")`, target edited. Severity and analysis are in the verdict note.

## 2. The T1 file list against the full list (`vitest list --filesOnly`, which imports no test file)
`taskset -c 1 timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs list --filesOnly --json=<f>` in /tmp/capdesk-cap154-qe:
- unset: 379 files, identical (C collation) to `git ls-files 'test/**/*.test.ts'` without test/fixtures/ (379).
- CAPDESK_T1_EXCLUDE = the 5 names: 374. full minus T1 = exactly the 5 calibration files; T1 minus full = empty. One stderr line names the 5.
- CAPDESK_T1_EXCLUDE = parse-work-p4b-qe only: 378; the difference is exactly that file.
- GITHUB_ACTIONS=true with the variable empty: 379, identical to unset.
- `test/core/positions/write-cap.test.ts` (heavy, not gated): exit 1, `names ... which is not on T1_GATED_FILES`. A glob `test/core/model/*.test.ts`: exit 1, same refusal.

## 3. Trial merges (`git merge-tree --write-tree`)
- main 751126c0 + 97cda017: clean (tree a338f03d). CAP-153 655180f1 + 97cda017: clean (6138c557). CAP-149 9b64e42a + 97cda017: clean (c7ea6e8a). Neither branch touches vitest.config.ts; CAP-149 adds 3 package.json scripts, CAP-153 touches neither file and no calibration file.
- Combined main + CAP-154 + CAP-153 + CAP-149 as dangling commits (tip 9a89b897, tree 878aebf3), clean. On that tree (throwaway worktree, now removed), with the QE file added: gate-tier 19/19, gate-tier-qe 10/10, test-subset-scripts 2/2, heavy-files 4/4, orphan-tests 26/26.

## 4. Guard files in the QE worktree at QE head 7ea2a147
gate-tier 19/19, gate-tier-qe 10/10, no-skip 61/61, invisible-chars 8/8, no-empty-registration 14/14, orphan-tests 26/26, heavy-files-qe 3/3, heavy-files 4/4. `npx eslint` on the new file 0, `npm run typecheck` 0, `prettier --check` clean. With CAPDESK_T1_EXCLUDE = the 5 names: gate-tier + gate-tier-qe 29/29.

## 5. CI environment (blocking, see verdict)
`GITHUB_ACTIONS=true taskset -c 1 timeout -s KILL 300 node node_modules/vitest/vitest.mjs run test/build/gate-tier.test.ts --maxWorkers=1`, ticket files byte-identical to 97cda017: **exit 1, 16 passed, 3 failed: c3, c5, c6.**
