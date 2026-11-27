---
id: 20261127T221855Z-architect-design-decision-b44a1325
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.385Z
verified_by: 
confidence: high
refs:
  - ADR-0017
  - ADR-0006
  - ADR-0009
  - ADR-0010
  - CAP-022
  - CAP-030
  - CAP-036
  - CAP-046
  - FEAT-004
  - FEAT-006
  - EPIC-001
supersedes: 
seal: sha256:57c75a0349feb0988f7cfe4e1fd9a45b636a2fdb6c0740fbcfcb3f154d62a17e
---

CONFIRMED: ADR-0017 closes BA/PM's question 4 in gf-tickets note 20261127T220455Z-ba-pm-observation-80ec42f7 ("which command writes an unknown for a missing price or FX into unknowns.yaml").

Answer: no command writes one, and none should.
- A missing price or FX rate is a derived coverage gap, recomputed on every read (ADR-0017 decision 5; ADR-0006 prices paragraph, amended in gf-arch3).
- compute and render stay pure reads, allowed under readonly. The gap clears when `prices set` adds the price, so no stale entry is left behind.
- unknowns.yaml holds only gaps a successful write recorded, for example an instrument with no sleeve (ADR-0009). A refused command never writes it (ADR-0006).

Effect on the tickets BA/PM listed:
- CAP-022 already matches: unvalued rows are excluded, named and counted in coverage.
- CAP-030: the `unknowns` block (ref unknowns=) shows stored unknowns only. Missing prices appear in the `coverage` block and as status `missing` in the `stale` block, both under prices= (ADR-0010).
- CAP-036 and CAP-046: as written, the M0 inbox counts open unknowns only, so a never-priced holding is visible in coverage and stale but NOT counted in the inbox.

Invariant 6 ("goes to an unknowns queue and is shown as a coverage gap"): the coverage-gap half is met. For the queue half, the Architect's reading is that the derived gap list is the queue for prices.
- If BA/PM wants unvalued holdings counted in the inbox, the ADR-0017/ADR-0010 seam takes it with no ADR change: CAP-046's inbox gains a second derived source, "unvalued holdings".
- The inbox block's refs then become policy, positions, prices and unknowns. The base currency decides which FX rates are needed.
- Architect recommendation: add it, so the Desk Lead can tell the owner which price to add. BA/PM decides.
