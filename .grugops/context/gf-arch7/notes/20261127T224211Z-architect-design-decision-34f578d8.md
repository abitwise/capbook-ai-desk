---
id: 20261127T224211Z-architect-design-decision-34f578d8
kind: decision
by: architect-design
at: 2026-11-27T22:42:11.679Z
verified_by: 
confidence: high
refs:
  - CAP-005
  - ADR-0002
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - ADR-0006
  - ADR-0018
  - ADR-0003
  - ADR-0016
  - NFR-01
  - CAP-001
  - CAP-020
  - CAP-022
  - CAP-023
  - CAP-030
supersedes: 
seal: sha256:89fe913dffacf951d21f64ce3de841f1c18df50f387c87409bb0581415b601ec
---

ADR-0002 amended (gf-arch7). This answers the three Architect open items in the CAP-005 Tech Lead plan (cap-005 note 20261127T223221Z-tech-lead-decision-8625e084) and states the `**` position. The edited text is marked "(gf-arch7)" in memory-bank/50-decisions/ADR-0002-determinism-enforcement.md.

1. VECTOR SOURCE: a table in ADR-0002 rule 5, marked normative.
   - test/core/model/num.test.ts must hold every row verbatim, as a table-driven test. It may add rows but never contradict the table. A changed row needs an ADR amendment first.
   - The table has 41 rows: formatAmount (the ties ending in 5: 1.005, 1.015, 2.675, 10.235, 0.125, -0.125, 0.375, 0.005), formatWeight, formatQuantity, the negative-zero rows and the RangeError rows.
   - Measured on Node v26.12.1 on Linux on 2026-11-27. toFixed and binary64 x are exactly specified, so the rows should hold on every ADR-0016 version. The Node 24.11.0 floor was not run (UNKNOWN - verify); the CI matrix proves it.
   - Rejected: the test file as the source. The test would define its own contract, and CAP-022, CAP-030 and the golden files need the contract before CAP-005 merges.

2. NEGATIVE ZERO: normalise. No formatter returns a negative zero.
   - When the toFixed result (or the stripped quantity string) matches ^-0(\.0+)?$, the leading "-" is dropped. So formatAmount(-0.001) is "0.00", formatQuantity(-1e-7) is "0" and formatWeight(0.3-(0.1+0.2)) is "0.00".
   - A value that rounds to a non-zero digit keeps its sign: formatAmount(-0.005) is "-0.01".
   - The input pattern of rule 5 is unchanged and still accepts "-0".
   - Rejected: the literal "-0.00". It shows a sign with no magnitude ("-0.00 pp" drift), and the sign would depend on operand order, so a refactor could churn golden files.
   - Rejected: a numeric threshold before rounding. It differs per formatter and is itself a binary64 boundary.

3. formatWeight INPUT: a FRACTION.
   - formatWeight(x) = (x * 100).toFixed(2), in percentage points, no "%" sign.
   - The x100 for display happens only inside formatWeight. Computation in src/core/model stays in fractions, which matches the policy target, limits.* and cash.floor (ADR-0006) and CAP-022's "weights sum to 1".
   - Every displayed percentage goes through formatWeight: weight, absolute drift formatWeight(w - t) read as pp, relative drift formatWeight((w - t) / t), cap and concentration shares, coverage formatWeight(3/4) = "75.00" (CAP-022, CAP-030).
   - The renderer appends "%" or "pp". JSON fields carrying formatWeight output name the percent unit.
   - The RangeError check runs on the SCALED value: formatWeight(1e19) throws (1e21).
   - Comparison scaling, ruled for CAP-022 and CAP-023: compute converts drift_band.abs_pp and rel_pct to fractions (/100) once, where it reads the policy, so breach tests compare fraction with fraction, unrounded.
   - Rejected: points input with the caller scaling. A missed x100 prints "0.12" for 12% with no type error.

4. `**` BAN AND CAP-005: yes, CAP-005 code must follow it.
   - Correction: the gf-arch6 text said CAP-005 creates decimal.ts. It does not; the ticket lists it as out of scope, and CAP-020 creates it.
   - CAP-005 adds the BinaryExpression[operator='**'] and AssignmentExpression[operator='**='] selectors to the src/core/model/** tier with NO exception, keeping the src/core/** syntax selectors, plus a lint fixture test. This tightens and relaxes nothing, so it fits the plan's floor that lint tiers are not weakened.
   - If the CAP-001 review lands the rule first, CAP-005 gets it on rebase.
   - CAP-020 adds the decimal.ts file exception in the same change that creates the file.
   - Checked on branch grugops/ticket-to-pr-CAP-005 at 88a5da1: src/core/model has no `**` operator (only JSDoc comments), and eslint.config.js has no `**` selector yet.

Follow-ups on the CAP-005 branch, for the engineer (relayed by the Orchestrator):
- formatWeight scales x100 and range-checks the scaled value.
- All three formatters normalise negative zero.
- num.test.ts adopts the table and drops the provisional "-0.00"/"-0" rows.
- The property test adds "never matches ^-0(\.0+)?$".
- The `**` lint rule and its fixture test.
CAP-005 stays In Development. No board move is made by this role.

Open, not decided here: breach tests on unrounded fractions mean a drift shown as "5.00" pp can breach a 5 pp band (0.65 - 0.60 = 0.050000000000000044). Whether to judge breaches on the displayed figure is UNKNOWN - verify, for BA/PM with the CAP-022 Tech Lead plan and for the owed M1 rounding ADR.

NFR-01: no target change, no new NFR. Two-way decision (an amended table, code and golden files), so not BLOCKED.
