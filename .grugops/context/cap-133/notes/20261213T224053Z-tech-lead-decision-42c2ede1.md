---
id: 20261213T224053Z-tech-lead-decision-42c2ede1
kind: decision
by: tech-lead
at: 2026-12-13T22:40:53.880Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - R-123-1
  - R-133-1
  - CAP-128
  - CAP-023
  - NFR-15
  - ADR-0001
  - 20261208T123412Z-security-nfr-decision-441193c1
  - 20261213T223040Z-orchestrator-decision-d6b5bc86
  - 20261213T223130Z-orchestrator-decision-4e367a7d
  - 20261213T222830Z-orchestrator-observation-de47744d
  - ready-tl-triage
supersedes: 
seal: sha256:3396fc4f18dcd1fd987522352b5446988f70878aee009e88d9b01b3f81fadc48
---

# Tech Lead plan: CAP-133 structural test, the parsed master is unreachable at planScoped's head read (R-123-1) (task ready-tl-triage)

Plan made at local main 13df09c3. Read only: the ticket, `src/core/positions/import.ts` (`checkRows` :317, `readMaster` call :335, `planImport` :465, `planScoped` call :472, a second `readHeads` at :505), `src/core/positions/store.ts` (`planScoped` :75, `readHeads` :77), `src/core/instruments/master.ts` (`readMaster` :85). **The ticket asks the Tech Lead to repeat BA/PM's probes at plan time. This task's routing (d6b5bc86) allows no runs, so they were not repeated.** That is T1, for the engineer, with the ticket's BLOCKED exit. Under owner delegation 4e367a7d.

## Level
**mid**, adapter `grugops-software-engineer-mid`. Sum 6. Size S holds while no `src` seam is needed (none is planned).

## Scores
- **F1 = 0.** 1 new file, `test/core/positions/cap133-master-lifetime.test.ts` (a helper file only if T1 needs one).
- **F2 = 1.** The mechanism is chosen below but not verified at plan time (no probe allowed in this task).
- **F3 = 2.** Test integrity: the test replaces a Security/NFR forward condition (441193c1); a false pass would retire it wrongly.
- **F4 = 2.** No precedent for `v8.queryObjects` in the repo (experimental in Node 26). `test/core/book/read-memory.test.ts` is the only `--expose-gc` user.
- **F5 = 1.** New tests in one layer.
- **F6 = 0.** No `src` change.
- Rule fired: 5 (sum 4-7: mid), 7 (F3 = 2).

## CAP-060 trigger check
No match.

## Dev tasks
Branch `grugops/ticket-to-pr-CAP-133` from local main; Node 26.13.0 or later (R-133-1).

**T1 Feasibility first (scratch, never committed).** Inside a vitest worker under `taskset -c 0`:
- (i) `gc` is reachable: `v8.setFlagsFromString("--expose-gc")` then `vm.runInNewContext("gc")`; if that fails in the worker, a child spawned by the test with `--expose-gc` and a declared timeout and kill timer (criterion 3);
- (ii) `v8.queryObjects(Marker, { format: "count" })` after `gc()` counts 0 for a dropped `Marker` and 1 for a kept one, inside one synchronous call;
- (iii) a wrapper installed with `vi.mock(..., importOriginal)` on `src/core/book/versions.js` is the `readHeads` that `store.ts` calls.
If (i) or (ii) fails both in the worker and in a child: stop, report `BLOCKED` with the probe output (ticket Dependencies); R-123-1 stays on its forward condition. No lock is used by T1.

**T2 The test.**
- Markers: `class TrackedMaster {}` and `class TrackedEntries extends Array {}`.
- `vi.mock` of `src/core/instruments/master.js` with `importOriginal`: a plain function (never `vi.fn`, whose call records would keep the master alive) that calls the real `readMaster` and, while armed, returns the same result with the master object re-homed on `TrackedMaster.prototype` and its `entries` array on `TrackedEntries.prototype`. Nothing in the test keeps a reference to either.
- `vi.mock` of `src/core/book/versions.js` with `importOriginal`: a plain `readHeads` wrapper that, while armed, on each call records whether the caller is `planScoped` (one `new Error().stack` check) and, for the first such call, runs `gc()` and records `queryObjects(TrackedMaster)` and `queryObjects(TrackedEntries)` counts, then calls the real `readHeads`.
- Fixture: a synthetic ledgered book whose master has at least 1000 entries with unique ids, written through `instruments set` (as `test/helpers/import-book.ts` `importBook` does), and an import of at least 1 row that resolves through it.
- G/W/T (criterion 1): Given that book, when `planImport` runs (dry run, then apply), then at least 1 `planScoped` head read was observed, both counts are 0 at the first one, and the result (errors, plan, bytes written) deep-equals the same import with the wrappers disarmed (pass-through), run on a fresh copy of the same book.
- Failure message names the retained object ("readMaster's master (or its entries) is reachable at planScoped's head read").

**T3 Criterion 2 mutations** in a throwaway worktree (never `git stash`, never committed): (a) `globalThis.__keep = master` after `import.ts:335` (QE P6); (b) `checkRows` returns `master.entries` (or a closure over it) in its result; (c) `master` moved to module scope. Each fails by name. Record each mutation and output.

**T4 Criterion 3.** Run the file 20 times alone under `taskset -c 0`, record the durations; it is not on `HEAVY_TEST_FILES`; `vitest.config.ts` does not change. Record the `ExperimentalWarning` text if any.

## E-lines
**0.** New file only.

## Local runs (case A)
- **Suite-lock runs: 2 at the candidate** (gate form, then `npm test -- --maxWorkers=1`). 0 at the base (batch 46 counts, note de47744d; Orchestrator confirms).
- T1, T3 and T4 are single-file light runs, no lock.

## Overlap with in-flight branches
- **CAP-128** (`grugops/ticket-to-pr-CAP-128`, at the gate now) changes `readMaster`'s body (a set of id strings during the read). No textual overlap (this test mocks through `importOriginal`). If CAP-128 merges first, cut from that main; if this merges first, CAP-128's gate runs this test. Either way the second merge's gate covers it.
- **CAP-023** (d6702c50) adds functions to `master.ts` for compute; `readMaster`'s return shape is unchanged there. No textual overlap.
- CAP-086: none.

## Dropped
- A `WeakRef` check (KeepDuringJob makes it red at a correct base).
- A heap-limit or RSS detector; any change to the 1536 MiB child.
- A `src` seam (re-score to M and return to the Tech Lead if T1 shows one is needed).

## Floor
- The test proves the head read happened (a refusal at the master read cannot pass it).
- The observer does not change the import's result.
- The three mutations fail it.
