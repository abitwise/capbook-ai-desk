---
id: 20261219T092727Z-software-engineer-observation-24516e38
kind: observation
by: software-engineer
at: 2026-12-19T09:27:27.594Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - 6b2f7e4c7c3799f9c309e0b32cf6c8cca27c1b19
  - 44280881
  - 56dab4a4
  - ADR-0036
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:e385a4e54e1b830fbb2427f16c6ddebf68f4a6c1ca30636a87731556ff2a58fd
---

Review: pass
Commit: 6b2f7e4c7c3799f9c309e0b32cf6c8cca27c1b19

Agent code review of CAP-046 (task cap046-review) against base 94716ae6, plan 56dab4a4, ADR-0036 decisions 1 to 4 and `pr-review-checklist.md`. No blocking finding. I did not write this change. Worktree /tmp/capdesk-cap046 was only read and stays clean; probes ran in scratch copies, now deleted.

## Result per check

- **Scope:** T1 to T8 are built as planned, 30 files, nothing unrelated, no new dependency, code or skip row. Both deviations are sound: `renderChanges(root, since)` returns refs and body, and `render()` has one envelope tail.
- **Criteria:** 1 to 15 and 17 to 21 each have a test that asserts the criterion. For 16 and 22, heavy cases (a), (b) and (e) are built as the criteria ask, at the bounds and one over. I read them and did not run them. The pass (5 of 5) is the engineer's. Their maxRSS and wall times are not recorded yet (F1).
- **Errors:** read order is heads, base, versions. A damaged `-status` manifest refuses. The head is read whatever the base is. `--since` text appears in `data.refs.since` only, never in a message.
- **E-lines:** E-046-1 to E-046-8 match the plan's wording and loosen nothing. The four JSON goldens equal the old ones once `data.accounts` is removed (compared by script). The two text goldens only gain account lines. E-046-4 is stricter. In E-046-8 the old asserts of (c) moved unchanged. QE/E2E still approves them.

## What I ran (core 0)

- At 6b2f7e4c: typecheck and build clean. The four new light files with `accounts.test.ts` and `blocks.test.ts`: 6 files, 106 tests passed. Walk over 100 abandoned runs: 141 ms.
- Six mutations, each caught by at least one test: open every workflow's manifest; skip a damaged manifest; do not read the head when the base is none; use the row's currency instead of the close's; leave cash out of the inbox count; use the price threshold for accounts.
- `--since` values: empty and bare give `FLAG_VALUE_INVALID`; `NONE`, `None`, ` none`, an upper-case id and `../x` give `REF_MALFORMED`.
- Trial merge with `grugops/planning` e85819e0 (holds CAP-041 and CAP-160): no conflict. On the merged tree typecheck and build are clean, and `book`, `render-golden`, `compute-golden`, `codes` and `cap166-section-check` pass: 5 files, 137 tests.

## The plan's three choices: all confirmed

1. `changes` shows position and cash rows only. ADR-0010 says so, account dates are in `stale`, and the line "No position or cash change since" stays true when only a date moved.
2. `BLOCK_KINDS` at 10. One list drives the registry and the existing golden, determinism, hostile-text and pure-read loops.
3. `data.missing.positions` for a manifest's missing base. It is the manifest's own key and the shared reader's shape, and ADR-0036 decision 4 asks for the reader's own faults.

## Interfaces for CAP-031 and CAP-028: no change asked

- **CAP-031** (plan 33e40f32): everything it names is there as it expects. When it extracts `changesBetween`, the equal-ids case must move with it. Today that check sits before the head is loaded, not in the last step of `renderChanges`. Without it, a block with `base=` equal to `positions=` would read "No position or cash change since" instead of "No change since".
- **CAP-028** (plan 7d9f059c): `unvaluedRead` is module-private, and that plan exports it. It refuses when either head is missing, so CAP-028 must check the heads first to print its fixed lines.

## Security review: yes

Three new bodies carry owner text (NFR-14), `--since` is a new caller input, and the ticket gives Security/NFR the NFR-15 check at the gate. Points to look at: `mdInline` on every book string in `changesBody` and `staleBody`, and the figures of case (e).

## Findings, none blocking

- **F1 (QE/E2E, at the gate):** criteria 16 and 22 ask for maxRSS and wall time to be recorded. Run `render-heap.test.ts` with `--reporter=default` and put the figures in the gate record.
- **F2 (QE/E2E, optional):** `REF_AMBIGUOUS` from `--since`, with `data.candidates.since`, is documented but untested, as the engineer says. The code reads right. My one attempt to force it with a module mock did not take effect, so it is unproven by a run.
- Lean lens: no finding.

The engineer's open point on ADR-0036 decision 3 and the ADR-0010 `inbox` row is closed: the text landed in 009c60a7 and the code matches it.

Not checked: the heavy file, T1 or T2, coverage, lint, macOS, the T1 selector on the final diff. The review holds for 6b2f7e4c only; the branch is behind `grugops/planning`.
