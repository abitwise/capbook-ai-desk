---
id: 20261215T024406Z-software-engineer-decision-ffa94b7a
kind: decision
by: software-engineer
at: 2026-12-15T02:44:06.927Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - ff4d977c
  - test/core/codes.test.ts:438
supersedes: 
seal: sha256:3f16651f4ff8630da48b8356996869ea263da669c42ffb6213748e219a74c4b9
---

# Software engineer (cap030-fix): choice for the codes.test.ts:438 gate failure — option (2), E-3

New head: ff4d977c on grugops/ticket-to-pr-CAP-030 (parent 130b89cd). One commit, test only; docs/commands.md and src unchanged.

Choice: option (2). Why option (1) was rejected: the Codes table's Commands column records the commands that raise each code (docs/commands.md line 3: each command ticket adds its codes here). render weights, drift, cash-buckets, caps and concentration raise WEIGHTS_UNAVAILABLE (CAP-030 criteria 12 and 19, ADR-0033 decision 2(c)). A cell of `compute` alone would be false, and any accurate cell fails `toBe("`compute`")`, so there is no truthful way to keep the test as written. ADR-0034 does not govern the Codes column (its docs rule is one command row per kind, which holds). The rest of the describe still holds: one row only, warning, exit none, registry equal to docs, code-unit order, no duplicates.

E-3 (owner signs "CAP-030 E-1..E-3"): test/core/codes.test.ts:438
- old: `    expect(cell("WEIGHTS_UNAVAILABLE").trim()).toBe("`compute`");`
- new (prettier wraps it over lines 438-440): `    expect(cell("WEIGHTS_UNAVAILABLE").trim()).toBe("`compute`; `render` (`weights`, `drift`, `cash-buckets`, `caps`, `concentration`)");`
The test title is unchanged.

Other changed cells: EXCESS_LABELS_UNAVAILABLE (+ `render cash-buckets`) is asserted with toContain("`compute`") at :439 and passes. FILE_MISSING and FILE_MODIFIED (+ compute/render clauses) have no exact-cell assertion. In the codes.test.ts describe only the cells for VERSION_TOO_LARGE, REF_AMBIGUOUS, the CAP-011 and CAP-021 rows and the :438 line are pinned, and CAP-030 changed none of the others.
