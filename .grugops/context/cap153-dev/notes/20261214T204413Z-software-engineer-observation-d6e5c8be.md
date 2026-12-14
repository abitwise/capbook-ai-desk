---
id: 20261214T204413Z-software-engineer-observation-d6e5c8be
kind: observation
by: software-engineer
at: 2026-12-14T20:44:13.693Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - 8db82f69
supersedes: 
seal: sha256:11ef4524b99f3404b1ead5372dc3971f372bd4252216b10e8c02ebaf634a9a70
---

CAP-153 test evidence at head 655180f1 (worktree `/tmp/capdesk-cap153`). Single light files only. No full suite and no heavy file ran.

**Green.** `taskset -c 0 timeout -s KILL 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/build/fixture-cache.test.ts --maxWorkers=1`: 1 file, **82/82 passed, 0 pending, 0 todo**. File time 215 ms. The slowest test took 15 ms (K3 node version), so no test is near 2500 ms and none needs a declared timeout (CAP-112). Cases: K1, K2, K3 (14 rows, one per mutator across all 9 inputs), K4 to K6, K7 (8 rows), K8 (5 rows plus 1), K9; C (9 rows); L1 to L7; R1 to R3; A1 to A4; E1 to E4, E6, E7 (E5 in `afterEach`); S1, S2; G1 (1 plus 12 rows plus 1), G2, G3 (2).

**Red (mutants on the helper; backup copy, restored byte-identical with `cmp` after each; no git stash).** Each mutant ran the guard file, and every one exited 1. Final source (after prettier):
- one key input dropped, **each of the nine**: format (K3 format), builder siblings (K3 sibling, K8 sibling), dist (2 K3 rows), lock, runtime, node (3 K3 rows), git, env (2 K3 rows), params (K3 param, S2);
- the restore hash check skipped: C flipped byte;
- the manifest written before the files: A1;
- the leak scan skipped: L1, L3;
- a hardlink in place of a copy on restore: R1, R3;
- the type check skipped: L4, L5, L6;
- a race rethrows instead of keeping the entry: A2;
- no eviction: S2; off reads the cache: E3, E4; no housekeeping: A3; a corrupt entry removed and not trashed: all 9 C rows;
- the entry-listing check removed: C leftover `tmp/` (red on the pre-prettier source; the text pattern no longer applies after reflow, behaviour unchanged).

**Existing guards, unedited** (run after the commit, because orphan-tests and invisible-chars read `git ls-files`): `heavy-files`, `heavy-files-qe`, `orphan-tests`, `no-skip`, `invisible-chars`, `root-guard`: 6 files, **111/111 passed**, 0 pending, 0 todo, exit 0. So **0 E-lines**.

**Checks.** `npm run lint` exit 0; `npm run typecheck` exit 0; `npm run build` exit 0; `npx prettier --check` on both files clean. Criterion 9: `git diff --name-only 72aaea62 HEAD -- test src scripts vitest.config.ts package.json package-lock.json .github` lists only `test/build/fixture-cache.test.ts` and `test/helpers/fixture-cache.ts`. Both files are plain ASCII.

**Not checked:** the gate run (criterion 10, 12: full suite, coverage, N, registry) is the Orchestrator's queue under the suite lock. The macOS leg (sockets, FIFO, `COPYFILE_FICLONE` fallback, ENOTDIR on E1) is `UNKNOWN - verify` until hosted CI. `cachedFixture` itself (the env wrapper) is not called by the guard, because doing so would write the repo's default cache directory; `optionsFromEnv` and `cachedFixtureWith` are covered.
