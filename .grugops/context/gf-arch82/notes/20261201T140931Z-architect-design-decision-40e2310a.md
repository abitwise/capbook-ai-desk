---
id: 20261201T140931Z-architect-design-decision-40e2310a
kind: decision
by: architect-design
at: 2026-12-01T14:09:31.538Z
verified_by: 
confidence: high
refs:
  - NFR-15
  - CAP-021
  - ADR-0026
supersedes: 
seal: sha256:343b127b1626ca84dc3fac0ff4dd37de73f8e543ffb088375b7e2ad6f5912edb
---

Architect/Design, subtask gf-arch82, 2026-12-01. Applies owner ruling W1 (Orchestrator note 20261201T140703Z-orchestrator-decision-2c547605, item 3) to NFR-15, ADR-0026 and ADR-0011. Source of the wording: gf-arch81 note 20261201T140201Z-architect-design-decision-7a3c4e58, section "NFR-15 wording proposed". No rule beyond W1 is added or changed.

## NFR-15 (memory-bank/plans/nfr/NFR-15.md, now 8000 of 8192 bytes)

- Target, new sub-bullet after `unknowns.yaml`, marked "(gf-arch81, owner W1 2026-12-01, note 2c547605)": `prices/<date>.yaml` at the largest size `prices set` accepts, in the densest shape it writes: rates only with minimal values, 201366 entries and 15303837 bytes, where the parse-work budget binds; for closes 16777216 bytes or less. A close `prices set` parses the master, then the prices file, one after the other (ADR-0011 gf-arch81). Measured (gf-arch81, scratch): 1288 MiB maxRSS for the rate file; 1467 MiB for the master (192842 entries) then 192841 closes. CAP-021 measures the whole command. Text as gf-arch81 proposed, with the marker in place of "(gf-arch81, with W1)".
- Applies to, appended with the same marker: `prices set` (CAP-021); CAP-022 for every prices file it parses.
- Source line: the amendment log is shortened to a list of subtask ids, plus "2026-12-01 (gf-arch81 W1, applied by gf-arch82)".

To make room, these were moved word for word to memory-bank/plans/archive/nfr/NFR-15-history.md under "Replaced 2026-12-01 (gf-arch82, ...)":
- the old Source line (retitle and amendment history);
- the old "Why 1536 MiB" bullet. Its 35 per cent headroom figure was already superseded by the gf-arch44 cash-rows figure. The bullet is restated in short form and keeps the gf-arch44 1152/1280 MiB figures and the `UNKNOWN - verify` on Node's default limit;
- in "Version writers and P1", the gf-arch39 motivation (a 23615129-byte parse at 1662 MiB) and the P1 approval chain. These are replaced by "(P1, owner-approved 2026-11-29; ADR-0006 "The write cap")";
- in "Verified by", the sentence comparing cash rows with the earlier gf-arch39 short-row wording.
Every current target, bound, write cap, P4 line, verification rule, known-gap rating and UNKNOWN stays in NFR-15.md.

## ADR lines marked owner-approved (marker "gf-arch82: owner-approved 2026-12-01, note 2c547605")

- ADR-0026: Status gf-arch81 E1 bullet (line 88); the `VERSION_TOO_LARGE` row's gf-arch81 sentence (124); "E1, the write check" (696); the three W1 case rows (717-719); the CAP-021 consequence check-1/check-2 bullet (884); and the NFR-15 heavy-child bullet, where "if W1 is approved" becomes "(W1 approved; ...)" (886).
- ADR-0011: Status gf-arch81 E1 bullet (64); A2 write-cap clause (276).
- The original "owner decision pending" text is kept and the approval is appended after it, as in ADR-0006 line 49.

## Not edited (outside this subtask's scope), still read "owner decision pending, W1"

- ADR-0006 line 51 (Status) and line 231 ("The bound").
- ADR-0015 line 7 (pointer).
The Orchestrator can route these to a later scribe edit. The approval itself is binding from note 2c547605.

## Board

None. CAP-021 is already Ready for Dev (Orchestrator, note 2c547605).
