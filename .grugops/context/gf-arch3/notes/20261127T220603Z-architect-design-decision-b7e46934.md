---
id: 20261127T220603Z-architect-design-decision-b7e46934
kind: decision
by: architect-design
at: 2026-11-27T22:06:03.921Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - ADR-0001
  - ADR-0002
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0010
  - ADR-0016
  - ADR-0017
  - ADR-0018
  - ADR-0019
  - NFR-01
  - NFR-03
  - NFR-10
  - NFR-11
  - NFR-13
  - NFR-14
supersedes: 
seal: sha256:f03038ee83a6c7522aafd2ada633660411e1ab2984a6a12b8128c8106c5341f5
---

gf-arch3 design summary: the owner decisions of 2026-11-27 (context owner-decisions) are applied to the ADRs and NFRs. New ADRs are ADR-0016 to ADR-0019. Amended: ADR-0001, ADR-0002, ADR-0004, ADR-0006, ADR-0007 and ADR-0010, plus NFR-11 and NFR-13. Each has its own decision note in this context. Decision 1 (config) was already applied by the Orchestrator and was not touched. Decisions 6, 7, 9, 10 and 15 are product or plan calls with no structural change; decision 9 (example inputs) is used by ADR-0019 fixtures.

MODULE MAP IMPACT (the gf-arch module map is unchanged)
- src/core/model: new decimal.ts (BigInt exact add, subtract, multiply, compare; ADR-0018). Valuation classification valued/unvalued and V over valued rows; ages by civil-day count; staleness judgement (ADR-0017).
- src/core/positions: trade-batch schema and application, producing a change set (ADR-0018). The refused-import result carries unmapped[], instrument_draft and the add, map and retry commands (ADR-0007).
- src/core/artifacts: the `stale` status column; the valuation-coverage section and fixed exclusion line in the valuation kinds (ADR-0010, ADR-0017).
- src/core/book: POSIX stored paths and a Windows-safe name test; init writes the book .gitattributes (ADR-0016).
- policy schema: optional excess_must_be_labelled (default false), the monitoring thresholds, and defaults materialised on policy set (ADR-0017).
- Dev tooling outside src/: evals/agent/ and scripts/evals/ (ADR-0019).
- Seams: the partial-sell basis rule is one function (pending the owner). The coverage measure is a single function, if BA/PM changes it. Evaluation check kinds are a registry that M6 extends.

NEW CODES: ROW_UNMAPPED, DECIMAL_STRING_REQUIRED, ACCOUNT_UNKNOWN, CURRENCY_MISMATCH, POSITION_NOT_HELD, QUANTITY_EXCEEDS_HELD and TRADES_EMPTY are exit 2 with the book unchanged. CASH_NEGATIVE and EXCESS_LABELS_UNAVAILABLE are warnings (exit 0).

NFR IMPACT (owners unchanged)
- NFR-13 (tech-lead): Node floor 24.11.0, 5-job matrix, platform statement.
- NFR-11 (uat-planner with ba-pm): at most 3 hours a month, pending owner confirmation.
- NFR-10 (tech-lead): unchanged in wording. A refused import now has no exception, and each new code needs the byte-compare test.
- NFR-01 (tech-lead): ages and judgement are pure functions of the as-of and stored inputs, and stored amounts are exact decimals.
- NFR-14 (security-nfr): the trade batch is schema-checked untrusted input.
- NFR-03 (tech-lead): the stored trade batch sits next to the computed version.
- No new NFR. The agent evaluations evidence anti-goal 1, for which the design gives no measurable target.

TEST STRATEGY IMPACT: see each ADR. Cross-cutting items:
- golden files for unvalued and stale rows and the threshold boundaries;
- materialised policy defaults;
- the trade-batch worked examples;
- a decimal.ts property test against rational arithmetic;
- the exact-floor CI job;
- the eval check logic's unit tests on canned artifacts.

MIGRATION IMPACT: none; this is greenfield, and the book format is free until M7 (ADR-0006).

BOARD: no ticket was moved. Tickets are BA/PM's in gf-tickets, and several now need edits (see the handover claim). No decision here is one-way and costly. The only BLOCKED item is the partial-sell cost basis, an owner answer BA/PM already asked for, which blocks CAP-020 only.
