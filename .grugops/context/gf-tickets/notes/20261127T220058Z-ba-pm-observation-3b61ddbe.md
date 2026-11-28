---
id: 20261127T220058Z-ba-pm-observation-3b61ddbe
kind: observation
by: ba-pm
at: 2026-11-27T22:00:58.313Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-002
  - FEAT-004
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0010
supersedes: 20261127T215520Z-ba-pm-observation-c6ad3739
seal: sha256:e1c63736136531e4c4077986e22be0fbbdc3928f895f33f4a0df53b4e1c17228
---

Supersedes 20261127T215520Z-ba-pm-observation-c6ad3739. Revised after gf-arch2 published ADR-0009 to ADR-0015.

Architect items that still hold back EPIC-001 tickets. When a decision lands, BA/PM writes the matching Given/When/Then into the ticket and re-checks the Definition of Ready.

Resolved by gf-arch2. The tickets were updated and these blockers are gone:
- SA-Q27: ADR-0009 (CAP-011).
- Confirmation storage: ADR-0012 (CAP-012).
- SA-Q14 and the head-moved check: ADR-0014 (CAP-017, CAP-018).
- SA-Q10 and the adopt rules: ADR-0011 (CAP-009).
- SA-Q19 and SA-Q18: ADR-0013 (CAP-025, CAP-048).
- SA-Q28 and the required-blocks check: ADR-0010 (CAP-036, CAP-046, CAP-047).
- SA-Q29: ADR-0015 (CAP-045).

Still open. Each needs an Architect ruling:
1. Where the forced role-load setting lives and which values are valid (FEAT-008 behaviour table; design 9 suggests .capdesk/config.yaml): CAP-042.
2. The rule for what counts as a mention of a signal, decision or dossier id in `verify` (FEAT-006 behaviour table): CAP-032, off the exit path.
3. How Compliance records a verdict on setup drafts before owner gate 1, when the drafts are still in .capdesk/scratch/ and not submitted. This follows from the SA-Q5 answer (design 6.3: Compliance runs before any artifact reaches the owner): CAP-037.
4. Which command writes an unknown for a missing price or FX into unknowns.yaml. compute is a read, but invariant 6 and ADR-0006 say a missing price is an unknown. It feeds the `unknowns=` ref and the M0 inbox count (ADR-0010): CAP-022, CAP-030, CAP-036, CAP-046.
5. The order of `init`, `adapter generate` and setup. ADR-0005 refuses adapter output unless .capdesk/config.yaml exists, so `init` runs before the adapter is installed. FEAT-002's "no book yet: init first" then means "no configured book (no policy)". Please confirm: CAP-037, CAP-043.
6. Follow-up from the BA/PM SA-Q1 decision 20261127T215414Z-ba-pm-decision-01d1e866: amend ADR-0006 (generic CSV paragraph) so a refused import writes nothing, unknowns.yaml included. Check the ADR-0004 example ledger entry for `positions import` too.
7. If the owner delegates them (gf-tickets owner question 2), the M0 passive-core preset values: CAP-013.
