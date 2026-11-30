---
id: 20261130T173207Z-architect-design-decision-c5ad845c
kind: decision
by: architect-design
at: 2026-11-30T17:32:07.165Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - CAP-094
  - ADR-0001
  - ADR-0006
  - NFR-15
supersedes: 
seal: sha256:5403470c8301ef0ea81263ef7a411fd834f3c0ce221bfd21d1ee32bc3a003433
---

Architect/Design gf-arch72: ruling on CAP-103 dev block G (note 232e8c3f). An at-budget parse child is killed by its 10 s SIGKILL timer under the full parallel suite. ADR-0001 is amended with the gf-arch72 lines: the Status paragraph, a new Decision row "Heavy-child test harness", 4 Alternatives, 2 Consequences and 1 Rollback paragraph. ADR-0006 and NFR-15 are unchanged. Within the rules, as set out below; Security/NFR confirms at the CAP-103 gate.

## Ruling: what the 10 s bound is for
- It is a test-harness safety net, not a product availability claim.
- NFR-15 is a heap claim. Its "Verified by" line records wall time and never asserts it.
- No NFR sets a CPU or wall bound on parsing (ADR-0001 Consequences, gf-arch65 "CPU"; Security/NFR G2, LOW).
- The 10 s figure was the scratch method of gf-arch65 and Security/NFR C3 (one child at a time on an idle machine). It is not a requirement.
- The heap cap carries the memory claim alone: a child passes only when it exits normally with its expected result under --max-old-space-size=1536.
- maxRSS does not move with load (alias shape: 1322-1358 MiB under the suite, 1327-1348 MiB alone). So the heap evidence does not depend on concurrency.
- G2 is not folded in: the safety kill is not a CPU bound, and Security/NFR keeps its rating.

## Mechanism (d): heavy project, safety kill, no CPU assertion
1. A heavy file is a test file that spawns a child with a heap cap of 1536 MiB or more. At ac9a4ac there are 10:
   - parse-work-calibration, parse-work-calibration-p4b, parse-work-p4b-children;
   - parse-work-read, parse-work-write, parse-work-write-p4b;
   - write-cap, cap074-qe, positions-diff-heap, parse-work-diff-qe.
   CAP-010's policy-heap joins when it lands.
2. vitest.config.ts runs the heavy files in project "heavy" (sequence.groupOrder 1, maxWorkers 2), and every other file in project "light" (groupOrder 0).
   - Both projects use extends: true, so the include set, globalSetup, env and coverage are unchanged.
   - Inside a heavy file, children still run one at a time.
   - One list is read by both the config and the guard.
3. A guard test checks that every test/**/*.test.ts passing --max-old-space-size=N with N >= 1536 is on the list, and that every listed file exists.
4. A heavy child's SIGKILL timer is a 120 s safety net, the value CAP-094 calibration and CAP-010 policy-heap already use. Each test's timeout is above the sum of its children's timers plus the parent's work.
5. maxRSS and wall time are recorded, never asserted. CPU time is not asserted.
6. A heap abort, or a kill at 120 s, still stops the ticket for the Architect.

## Measurements
Setup: CAP-103 ac9a4ac in a detached scratch worktree, `vitest run --coverage`. Node 26.12.1 on Linux. The CPU is a Ryzen AI 9 HX 370: 4 cores (8 threads) at 5.16 GHz and 8 cores (16 threads) at 3.29 GHz. Other agents' work also ran on the machine.

| Run | Result | Time | Child walls | Load (1-min) |
|---|---|---|---|---|
| Baseline, full file parallelism | 4436/4437; criterion 2 alias n-1 killed at 10 s | 450 s; p4b calibration file 438 s (243 s alone) | calibration alias 9.3 s; side probe during the suite: alias 13.6 s, `- [a]` 19.2 s | 26-33 |
| 2-slot cross-worker lock, 10 s timers unchanged | no child killed; 2 FAILED on their own 60 s vitest test timeouts (slot wait up to 86.8 s behind 40-50 s 4096 MiB builder children) | 431 s | 10 s-timer children max 8.4 s | up to 17 |
| Heavy project, 2 wide, 10 s timers unchanged, 9 heavy files | 4437/4437; 0 skipped, 0 todo | 415 s | max 7.0 s (cash-like, writer-cash); CAP-094 calibration max 7.0 s | heavy phase <= 4.5 |
| Heavy project, 2 wide, 10 s timers unchanged, all 10 heavy files | 4437/4437; 0 skipped, 0 todo; 226 files; lines 99.01% | 414 s; light files done by ~52 s; p4b calibration 50-413 s (critical path) | max 7.1 s; alias 3.6-3.7 s | not recorded |

- CPU time is not load-invariant:
  - alias shape alone: 5.2-5.4 s CPU; under the suite: 13.2 s;
  - `- [a]` shape: 7.2 s CPU alone, 18.4 s under the suite.
- Pinned to one logical CPU with no other load:
  - cash-like: 9.2 s wall (9.1 s CPU) on a 5.16 GHz core, 11.8 s wall (11.7 s CPU) on a 3.29 GHz core;
  - alias: 4.1 s and 5.9 s.
- So 10 s fails on one slow core with no contention at all. It is not a bound that can hold on the CI matrix.
- Rejected:
  - (a) a CPU budget: measured above;
  - (b) the semaphore: the wait spends the declared timeouts of merged tests, and it adds stale-lock and starvation code;
  - (c) raising the timer only: light tests with their own 10 s git timers keep competing with 6-8 children of 1.3-1.4 GiB each, and the suite is slower;
  - keeping 10 s with serialisation: about 1.4x headroom on fast cores, and killed on one slow core.

## Assertion ruling, and which files change
- A kill timer or a declared timeout on a merged test is an assertion. Changing it needs the owner's sign-off by name.
- Project wiring is not an assertion when the test-file, test and skip counts and the coverage threshold are unchanged. The engineer records those counts before and after.
- Merged test files: none changes. write-cap.test.ts and cap074-qe.test.ts keep their 50 s timers; they measured at most 10.0 s, and raising them would need the owner. Also unedited:
  - parse-work-calibration.test.ts (CAP-094; already 120 s);
  - parse-work-read, parse-work-write, parse-work-write-p4b;
  - positions-diff-heap, parse-work-diff-qe.
- Changed: vitest.config.ts (wiring), plus one new guard test.
- CAP-103's own new files (parse-work-calibration-p4b.test.ts, parse-work-p4b-children.test.ts): 10_000 becomes 120_000, and the test timeouts are raised to match.
  - These are not existing-assertion changes, so no owner sign-off is needed.
  - They do reverse ticket lines, which BA/PM rewords (next section).
- B-3 is separate and still needs the owner's name.

## Where it lands: CAP-103 itself
- CAP-103 is blocked on this ruling and introduced both the 10 s timers and the 37-shape file.
- The change touches no src and no merged assertion.
- CAP-094 is not on main yet, and CAP-103 stacks on it. A separate ticket would add a merge-order dependency for one config file.
- If the Orchestrator prefers a separate ticket, it must merge before CAP-103, and CAP-103 rebases onto it.

## BA/PM rewording (proposed; Orchestrator routes)
- Rule "A child": a 120 s SIGKILL safety timer (gf-arch72), one child at a time within a file, heavy files in the heavy project. maxRSS and wall time are recorded, never asserted.
- Criterion 7 CI line and the Test notes "Timer flake": replace "No weight, budget, shape or timer is loosened" with "No weight, budget or shape is loosened; the safety timer is 120 s (gf-arch72)".
- NFRs touched: "0 kills at 10 s" becomes "0 kills".
- CPU (G2) line: "the 120 s kill is a harness safety net, not a CPU bound (gf-arch72)".
- Add a criterion for the heavy project and the guard, as listed in the next section.

## CAP-103 engineer, next step
1. In vitest.config.ts, add projects light and heavy as above. The heavy list is one exported constant with 10 files.
2. Add a new guard test over test/**/*.test.ts, as in item 3 of the mechanism.
3. In the two new CAP-103 files:
   - one KILL_MS = 120_000 for the 1536 MiB parse children;
   - test timeouts at least (children x 120 s) + 60 s;
   - comments read "120 s safety kill, wall recorded, not asserted (gf-arch72)";
   - the 4096 MiB builder children keep their timers.
4. Record in the engineer note:
   - the file, test and skip counts and the coverage before and after (226 / 4437 + guard / 0);
   - two consecutive green full suites;
   - the per-shape maxRSS and wall;
   - the heavy-phase start and end.
5. Gate as before. B-3 waits for the owner. CI legs (Node 24.11, macOS, the 20-minute job limit) stay UNKNOWN - verify until the matrix runs. A kill at 120 s on any leg goes to the Architect.
