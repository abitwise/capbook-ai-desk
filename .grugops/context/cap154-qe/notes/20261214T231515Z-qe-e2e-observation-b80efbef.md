---
id: 20261214T231515Z-qe-e2e-observation-b80efbef
kind: observation
by: qe-e2e
at: 2026-12-14T23:15:15.464Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - ADR-0035
  - 97cda017
  - 7ea2a147
supersedes: 
seal: sha256:39e8343f4492630a7beffa0decf89bbe4c75db74e241ccd9ab02ddababc9e28a
---

CAP-154 QE mutants and the QE gap tests. QE head **7ea2a147** on grugops/qe-CAP-154 (one commit on 97cda017): new file `test/build/gate-tier-qe.test.ts`, 10 tests G1 to G10. **No existing test line is edited, so there are 0 new E-lines.** A new file is not an E-line (criterion 9).

Each mutant was applied alone to the QE worktree, one file was run on core 1, and the file was restored with `git checkout -- <file>` and checked byte-equal. Script: /tmp/claude-1000/s/316987055407/scratchpad/mutants.mjs.

| Mutant | gate-tier.test.ts (dev) | gate-tier-qe.test.ts (QE) |
|---|---|---|
| M01 drop fixed `tsconfig.build.json` | **survived** | killed G1, G2 |
| M02 drop fixed `test/helpers/build-dist.ts` | **survived** | killed G1, G2 |
| M03 drop fixed `package-lock.json` | **survived** | killed G1 |
| M04 skip the closure in select | killed c10-c12, c14 | killed |
| M05 closure does not recurse | killed c11-c13 | killed |
| M06 invert fail-safe in select (reason gives exclude) | killed c10, c12, c14 | killed G5, G8 |
| M07 invert fail-safe in allRun | killed c14 | killed G8 |
| M08 GATED drops its last name (off by one) | killed c1, c11, c14 | killed |
| M09 select loop skips the last gated file | killed c10, c11, c14 | killed |
| M10 `matched.length > 1` | killed | killed |
| M11 no dirty check | killed c14 | survived |
| M12 rename detection on (`--find-renames`) | **survived** | killed G2 |
| M13 diff without `-z` | **survived** | killed G3 |
| M14 GIT_* not stripped | **survived** | killed G4 |
| M15 unresolved import skipped | killed c12 | survived |
| M16 dist with no src skipped | killed c12 | survived |
| M17 unrecognised `import(` accepted | killed c12 | survived |
| M18 gated file not at HEAD gets `[]` | **survived** | killed G5 |
| M19 two-dot diff | **survived** | killed G6 |
| M20 a bad base excludes all | killed c14 | killed G8 |
| M21 the catch excludes all | killed c14 | survived |
| M22 config T1_GATED_FILES drops a name | killed c1, c3 | killed |
| M23 config: no GITHUB_ACTIONS check | killed c7 | survived |
| M24 heavy exclude ignores T1_EXCLUDE | **survived** | killed G9 |

**The dev suite alone kills 16 of 24. With the QE file, it kills 24 of 24.** The main hole was that c10 and c11 iterate the script's own exported `FIXED_TRIGGERS`, so dropping a fixed path also dropped it from the test. G1 now pins the 8 paths to the ADR-0035 §2.4 item 3 text.

QE tests:
- G1: the fixed paths equal the ADR's 8, and each one alone runs all 5.
- G2: a renamed or deleted tsconfig.build.json or build-dist.ts runs all 5.
- G3: a space and non-ASCII closure path.
- G4: GIT_DIR and GIT_WORK_TREE in the caller's env.
- G5: a run from a subdirectory excludes nothing.
- G6: three-dot (a closure change only on an advanced base excludes all; mergeBase is the fork).
- G7: a merge commit bringing a yaml change runs all 5, byte-identically.
- G8: git missing from PATH excludes nothing.
- G9: with all 5 named, heavy's exclude gains exactly the 5, and light's and root's excludes are unchanged. It uses a fresh config import under `vi.resetModules`.
- G10: a new import in the real yaml.ts joins all 5 real closures (overlay tree, no file edit).

Every case restores the env it sets. The file is green under GITHUB_ACTIONS=true and under CAPDESK_T1_EXCLUDE.
