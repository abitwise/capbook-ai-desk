---
id: 20261128T085127Z-architect-design-decision-8aebe6b4
kind: decision
by: architect-design
at: 2026-11-28T08:51:27.025Z
verified_by: 
confidence: high
refs:
  - ADR-0026
  - ADR-0007
  - ADR-0006
  - CAP-017
  - CAP-016
  - NFR-14
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - src/core/positions/rows.ts
supersedes: 
seal: sha256:aabe54db2b23f4d01ff6a97d69656c908f1faa926e84939973fa87bd61020356
---

Architect/Design, gf-arch15, ruling 5 of 6: Security/NFR AR3, the uncapped COLUMN_UNKNOWN field (context cap-016, note 20261128T083802Z-security-nfr-decision-f8b15e75, plan question (a)). The ADR-0026 code table row for COLUMN_UNKNOWN is amended in place and marked (gf-arch15).

Ruling:
- The CAP-016 reader keeps the header name whole, as ratified.
- In the command result (CAP-017's mapping of CsvProblem to Problem), a name longer than 64 code points is cut to its first 64, followed by "...", and the message says so.
- A name of 64 code points or fewer is echoed whole. A code point is never split; decoded input holds no lone surrogate.
- This applies the general echo cap of ruling 4 (ADR-0007, gf-arch15).
- The bytes of whatever is echoed are escaped per ruling 1 (JSON) or ruling 2 (text). The cut happens first, on the raw value.
- Why 64: the longest ADR-0006 column name is 10 characters (cost_basis). 64 is enough to recognise a mistyped name, and it bounds the 10 MB single-name flood Security measured to one short line.
- The input cap (ruling 3) already bounds the total. The cut bounds the display.

Landing: CAP-017. Case: a 100-code-point unknown name gives a field of 64 code points plus "..." and the cut message; a name of 64 or fewer code points is whole.
- CAP-016 is unchanged. It is in Ready for UAT, and its AR3 entry stays an accepted risk for CAP-016 as merged.

No owner approval needed.
