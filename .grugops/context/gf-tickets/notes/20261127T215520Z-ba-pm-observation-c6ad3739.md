---
id: 20261127T215520Z-ba-pm-observation-c6ad3739
kind: observation
by: ba-pm
at: 2026-11-27T21:55:20.516Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - ADR-0003
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0007
supersedes: 
seal: sha256:2507fbf470cb6015c0f12e2fdf544ed76c0fea20b9fa1581067789e7ed03e6c2
---

Architect items that hold back EPIC-001 tickets. When a decision lands, BA/PM writes the matching Given/When/Then into the ticket and re-checks the Definition of Ready.

A. Already in gf-arch2's scope (in progress in parallel):
- SA-Q27, the command that writes instruments.yaml: holds back CAP-011, and through it CAP-037 and CAP-038.
- Where owner-confirmation records are stored: CAP-012, CAP-037.
- SA-Q14, the source name per import and where a version's as_of comes from: CAP-017 (part 2) and CAP-018 (part 1). CAP-019, CAP-029, CAP-037 and CAP-038 wait behind CAP-017.
- SA-Q10 and the `ledger adopt` refusal rules: CAP-009.
- SA-Q19, an open run and run start while one is open: CAP-025.
- SA-Q28, block kinds for the changes, inbox and stale-data sections, and SA-Q18, Compliance FAIL on a stored status pack: CAP-036.
- SA-Q29: BA/PM chose option (a) for M0 (edit + adopt). If gf-arch2 rules it structural, that ruling replaces it (CAP-009).

B. Not in any subtask's scope yet. Each needs a ruling:
1. How `positions import` apply detects that the head moved since the dry run (FEAT-003 behaviour table): CAP-017.
2. Where the forced role-load setting lives and which values are valid (FEAT-008 behaviour table; design 9 suggests .capdesk/config.yaml): CAP-042.
3. The rule for what counts as a mention of a signal, decision or dossier id in `verify` (FEAT-006 behaviour table): CAP-032.
4. Where the check lives that a status pack contains every required section, in `verify` per artifact kind or elsewhere. The product rule (a pack missing a section never reaches the owner) is set in CAP-036.
5. How Compliance records a verdict on setup drafts before owner gate 1, when the drafts are still in .capdesk/scratch/ and not submitted (follows from the SA-Q5 answer): CAP-037.
6. Which command writes an unknown for a missing price or FX into unknowns.yaml. compute is a read, but invariant 6 and ADR-0006 say a missing price is an unknown. This affects the `unknowns` block and the M0 inbox: CAP-022, CAP-030, CAP-036.
7. Order of `init`, `adapter generate` and setup. ADR-0005 refuses adapter output unless .capdesk/config.yaml exists, so `init` must run before the adapter is installed. The setup flow's "no book yet: init first" (FEAT-002) then means "no configured book (no policy)". Please confirm, so CAP-037 and CAP-043 script the right order.
8. Follow-up from the SA-Q1 decision: amend ADR-0006 (generic CSV paragraph) and, if needed, the ADR-0004 example entry so a refused import writes nothing, unknowns.yaml included.
9. If the owner delegates them (owner question 2), the M0 passive-core preset values: CAP-013.
