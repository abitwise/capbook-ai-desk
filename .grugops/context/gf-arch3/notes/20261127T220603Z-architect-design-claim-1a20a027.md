---
id: 20261127T220603Z-architect-design-claim-1a20a027
kind: claim
by: architect-design
at: 2026-11-27T22:06:03.970Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - EPIC-001
  - EPIC-007
  - FEAT-003
  - FEAT-004
  - FEAT-006
  - FEAT-035
  - CAP-001
  - CAP-004
  - CAP-017
  - CAP-020
  - CAP-022
  - ADR-0016
  - ADR-0017
  - ADR-0018
  - ADR-0019
  - NFR-11
supersedes: 
seal: sha256:95e18a99ddcc20cdf6670ab1f5e998f0145dbb5975cfb421379e7fb06362f978
---

Handover and open items from gf-arch3. These are unverified judgements and not load-bearing until confirmed.

For the owner, through the Orchestrator:
1. NFR-11: confirm "at most 3 hours in a normal month" (the Orchestrator's reading of "can be few hours").
2. ADR-0017: confirm the reading that decision 11's "flagged stale" applies past stale_price_days, with the date and age always shown.
3. ADR-0018: the partial-sell cost basis, (a) average cost or (b) owner-stated. The Architect recommends (a). CAP-020 waits on this.

For BA/PM. These tickets now contradict the ADRs; the Architect edited none of them.
- CAP-001 (acceptance "Node 22.13 or later") and CAP-004 (matrix "Node 22.x, 24.x, 26.x") need the ADR-0016 floor and matrix. Every ticket NFR-01 line saying "Node 22/24/26" becomes "Node 24.11.0/24.x/26.x".
- CAP-022 says "excess_must_be_labelled: true shows a breach". Under decision 13 and ADR-0017 the default is false and excess is shown with no breach. CAP-022 should also gain the valuation-coverage count and the exclusion line.
- The stale-block ticket gains the status column and the threshold boundary tests (ADR-0017). The policy schema ticket gains the optional fields and materialised defaults.
- CAP-020 can take its flags, schema and codes from ADR-0018. Still open: opening balances stated in chat, cross-currency settlement, positions close for a non-sale. CASH_NEGATIVE as warning versus refusal, and not advancing accounts[].as_of on trades, are Architect defaults BA/PM may change.
- CAP-017 should name the ADR-0007 refusal contract (unmapped[], add_command, map_command, retry_command, ROW_UNMAPPED).
- ADR-0019 proposes three M0 eval cases for EPIC-001, owned by qe-e2e: status-figures-example, status-figures-gaps and status-figures-after-update. FEAT-035's open item on early cases is answered for M0.
- Native Windows: place it in a later milestone (EPIC-007 likely) at coding-agent CLI parity.
- Valuation coverage is measured by a count of rows. A value-based measure is BA/PM's call, if wanted.

For the AGENTS.md scribe: any Node 22 mention becomes Node >= 24.11.0 (ADR-0016).

For the System Analyst: the FEAT-003, FEAT-004 and FEAT-006 behaviour rows for SA-Q7, SA-Q8, SA-Q16, SA-Q17 and SA-Q23 can point at ADR-0017, ADR-0018 and ADR-0019.

UNKNOWN - verify, for the Tech Lead and later:
- a book on a WSL /mnt/c drive;
- unattended harness driving for evals (CAP-002);
- the false-positive rate of the figures_from_core heuristic;
- the transitive dependency licences (CAP-001 licence gate).
