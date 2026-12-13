---
id: 20261213T101426Z-ba-pm-decision-f5dfc9ed
kind: decision
by: ba-pm
at: 2026-12-13T10:14:26.598Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - CAP-022
  - CAP-128
  - A-023-2
  - EPIC-001
  - FEAT-004
  - FR-04
  - NFR-01
  - NFR-15
  - ADR-0017
  - ADR-0002
  - memory-bank/plans/tickets/CAP-023.md
supersedes: 
seal: sha256:1aecadac75db6dd8bff7874c5d660a7e24592e73a828bc75bfe9a1ea25b0874f
---

# BA/PM: CAP-023 DoR re-check at local main 723a7d89 — not ready, stays in Backlog (blocked by Architect A-023-2)

Task cap-023-ba, on Orchestrator routing 3a6c28d0. Ticket: memory-bank/plans/tickets/CAP-023.md (Readiness paragraph "DoR re-check (cap-023-ba)").

## Verdict
Not ready. Stays in Backlog. No board move. The CAP-022 dependency is cleared (Done 2026-12-08, merge 63f6f409).

## Missing input (the one blocker)
Design item **A-023-2, owner: Architect** (ADR-0017 decision 12 amendment). Decision 12 fixes `breaches` entries as `{type, sleeve, account, instrument}` with four types and says a reshape needs an amendment. A sector or country breach cannot name its sector or country in that shape. Questions:
- (a) concentration breach `type` names, the field that holds the name, and the sort position;
- (b) whether the three concentration limits go in `limits` (a reshape) or in `concentration`;
- (c) the `concentration` key shape, and which parts are `null` under `WEIGHTS_UNAVAILABLE` (the shares) and which stay (gap lists and counts, decision 9). Decision 12 nulls a weight-based key as a whole;
- (d) confirm only: a coverage share below 0% in an overdraft book with V above 0 (V 1000.00, unmapped 5000.00, cash -4000.00 gives "-400.00%") is shown as computed.
BA/PM's suggested default is in the ticket's Scope. Criteria 3, 5 and 13 name their breach entry once it is ruled. In Design is 0/2.

## Folded in from the code on main (observation in this context)
- Scope: `readInstruments` read, held-only cut at read time, valued cut in the figures; the three unvalued reasons; the reused CAP-022 functions and files; decision 9 domain over every concentration, cash line, non-base and coverage share.
- Criterion 3 gains a figure (sector_max 0.30, technology 0.40, exactly 1 entry naming technology). Criterion 14 pins the V-not-above-0 message and `breaches: []`.
- New criterion 15: share-out-of-range through concentration alone (V 1.00 book), the second fixed message, `weights` and `cash_buckets` null, gap lists still shown.
- Dependencies: CAP-022 cleared; A-023-2 open; CAP-128 related, not blocking; expected existing-test edits (three compute golden files, any key-set or breach-shape pin), owner name before merge.
- Test notes: example golden, heavy child `test/cli/compute-heap.test.ts` with the canonical block master (Security/NFR 696dd516), headroom 256-384 MiB (QE ec801afb).

## Checks
Problem, scope, INVEST, NFR targets (NFR-01 0 differing bytes; NFR-15 1536 MiB heap child exits 0), test notes, size, priority: pass. Acceptance and "no major unresolved blocker": fail on A-023-2.

## Size and priority
M, at its top, 15 criteria. P1. An L from the Tech Lead needs no split. No owner item.
