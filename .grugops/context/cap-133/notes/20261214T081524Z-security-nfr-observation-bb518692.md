---
id: 20261214T081524Z-security-nfr-observation-bb518692
kind: observation
by: security-nfr
at: 2026-12-14T08:15:24.958Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - cap133-sec
  - R-123-1
  - R-133-1
  - R-133-2
  - NFR-15
  - NFR-08
  - EPIC-001
  - FEAT-003
  - 1c0c6359
  - 0b2dbaf5
  - branch:grugops/qe-CAP-133
  - 20261214T080900Z-orchestrator-decision-0b816c7c
  - 20261214T080809Z-qe-e2e-decision-8bf3c74f
  - 20261214T080753Z-qe-e2e-observation-8c75f44c
  - 20261208T123412Z-security-nfr-decision-441193c1
supersedes: 
seal: sha256:abf3134e2413b4f304676902ad5953da97f91a5ae789996650107bf675e857d0
---

# Security/NFR (cap133-sec): CAP-133 evidence, extra mutations and accepted risks (NFR-15, NFR-08 reviewed)

Routing 0b816c7c. Product 1c0c6359 (`grugops/ticket-to-pr-CAP-133`), QE 0b2dbaf5 (`grugops/qe-CAP-133`). Read in /tmp/capdesk-cap133 and /tmp/capdesk-cap133-qe. Probes ran in my own detached worktree at 0b2dbaf5, which I removed afterwards. Linux, Node v26.14.0. Every run was one file: `taskset -c 0 timeout -s KILL 300 npx vitest run <file> --maxWorkers=1 --coverage.enabled=false`. **I ran no full or heavy suite and did not take the suite lock.** Config: lean, ASVS L1, block_on high, compliance_regime [].

## Surface
- Test only. The diff from f71365a0 adds two files (`test/core/positions/cap133-master-lifetime.test.ts` and `cap133-qe-entry-lifetime.test.ts`). There is no `src` change, no existing-test edit, and no change to `vitest.config.ts` or `HEAVY_TEST_FILES`.
- Test hygiene:
  - synthetic data only (NFR-08);
  - books are temp dirs from `tempDir`;
  - no child process, no network, no secrets.
- The wrappers are plain functions, not `vi.fn`, so they hold no reference to the master.
- `v8.setFlagsFromString("--expose-gc")` is process-wide in the worker. Its only effect is a `gc` callable in new contexts, so other files are not affected. The lock-chain gate d92a9685 passed with 341 files.
- No runtime exposure. No compliance hand-off: tests only, and no new handling of financial data.

## Fail-closed checks (read in the code)
Each of these asserts makes a broken observer go red, not green:
- `masters >= 1` (engineer) and `marked >= 1200` (QE): the marking ran.
- `reads >= 1`: the `planScoped` frame match (`stack.split("\n")[2]`) found at least one head read. If the stack format or `Error.stackTraceLimit` changes, the test fails.
- A refusal at the master read cannot pass, because no head read happens.
- Every `planScoped` head read is checked, not only the first. That is stricter than the ticket.
- The armed result must equal the disarmed result.

## Runs
- Base 0b2dbaf5, 1 run each:
  - engineer file: 2 passed, 10.5 s per process;
  - QE file: 2 passed, 7.7 s per process.
  - Both print the `ExperimentalWarning` for `v8.queryObjects()` once.
- CAP-128 interaction: with `master.ts` from CAP-128's QE head 024a44da (the repeated-id `Set` in `readMaster`), both files pass (2 passed each). Whichever of CAP-128 and CAP-133 merges second is covered.

## Mutations
Scratch worktree only. `src` was restored after each mutation, nothing was committed, and each mutation typechecks. The result is the same for both cases (dry run and apply).

| id | mutation | engineer file | QE file |
|---|---|---|---|
| d (QE) | `checkRows` result keeps `[...master.entries]` | PASS (missed) | FAIL, 1200 |
| g (QE) | `checkRows` result keeps `master.entries.map((e) => ({ ...e }))` | PASS (missed) | PASS (missed) |
| h (new) | `readMaster` moved to `planImport`, passed into `checkRows`, `master.sha256` read after `planScoped` (live local across the head read) | FAIL, `{master: 1, entries: 1}` | FAIL, 1200 |
| i (new) | as h, but `master` is not used after `checkRows` (a dead local) | FAIL, `{1, 1}` | FAIL, 1200 |
| j (new) | `checkRows` result keeps `new Map(master.entries.map((e) => [e.id, e.name]))` (strings only) | PASS (missed) | PASS (missed) |
| k (new) | `readMaster` adds `raw: read.bytes` to its ok result; `checkRows` keeps `master.raw` | PASS (missed) | PASS (missed) |

Reading:
- **Covered:** both files together catch any retention by identity of `readMaster`'s parsed result: the result object, its `entries` array, and every entry object. The route can be the heap, a closure, module scope, a cache in `master.ts` (QE f), or a frame on the stack (h, i).
- **Stack-held master:** h and i are the most likely refactor shape, and they are caught. i also shows that an interpreted frame keeps a dead local live across the head read. So the test flags what the runtime really retains, not only what the code still uses.
- **Not covered:** any value derived from the master. That means a deep copy (g), a string index (j), or the raw bytes through a new `MasterResult` field (k). Marker detection pins identity only (R-133-2 below).

## Accepted risks (risk owner Olger Oeselg, LOW delegation ecadf64c)
- **R-133-2, LOW (QE G-2, widened):** derived master data (g, j, k) kept past `checkRows` escapes both files.
  - Why LOW:
    - the code is correct today;
    - a derived copy is a deliberate, visible construct in a diff;
    - its cost is bounded by the master read bound (at most 16 MiB of bytes; about 27 MiB parsed in the writer shape, 441193c1 section 2);
    - the worst outcome is an availability-only heap abort with the book byte-identical (NFR-10).
  - **Narrow review condition (Security/NFR delta check of master lifetime).** It replaces the 441193c1 forward condition and applies only to a diff that does any of these:
    - (1) changes the ok variant of `MasterResult` (master.ts) or of `RowCheck` (import.ts);
    - (2) moves the `readMaster` call out of `checkRows`, or adds a `readMaster` call on the import or store path;
    - (3) adds module-level mutable state or a cache to `src/core/positions/import.ts` or `src/core/instruments/master.ts`.
  - Watch: Security/NFR.
- **R-133-1, LOW (QE G-4, stands):** `v8.queryObjects` is experimental in Node 26.
  - If the API is removed or changes shape, the file throws or fails its asserts. That fails closed.
  - The residual case is a silent undercount (always 0). The tests have no positive control at run time, so that case would pass without detecting anything.
  - Recommendation, not blocking: at the next touch of either file, or in a P3 follow-up, add a positive control. Count one kept tracked object, expect 1, before the import.
  - macOS and hosted CI: `UNKNOWN - verify`. The first hosted run is the check, and a red run there fails closed.
  - Watch: Tech Lead, at each Node 26 update.
- **G-5, LOW (flake watch):**
  - Per-case timeout: 60 s.
  - Observed: 2 to 2.5 s per case alone. The worst per process under a shared core is 22.3 s (QE), which includes the tsc `build-dist` setup. That leaves more than 5 times the margin.
  - A timeout would be a red gate (fails closed), never a false pass. No action.
  - Watch: Orchestrator, at the gate.
- **G-3 (QE): `UNKNOWN - verify`.** The first gate-form run that carries both branches must show 342 files, 9088 tests and N = 0.

Evidence (scratch, not committed): /tmp/claude-1000/s/316987055407/scratchpad/cap133-sec/ (bin/mutate.py, bin/run.sh, mutations.txt).
