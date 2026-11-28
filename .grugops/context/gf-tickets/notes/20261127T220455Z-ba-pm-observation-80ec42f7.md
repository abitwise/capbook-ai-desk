---
id: 20261127T220455Z-ba-pm-observation-80ec42f7
kind: observation
by: ba-pm
at: 2026-11-27T22:04:55.464Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0010
  - ADR-0016
supersedes: 20261127T220058Z-ba-pm-observation-3b61ddbe
seal: sha256:9a462b3001d16cd8ed7e5fa0775a2edb1a4b850e1bcd1a5d71d46645d1bdd911
---

Supersedes 20261127T220058Z-ba-pm-observation-3b61ddbe. Revised after the owner decisions (context owner-decisions) and the gf-arch3 subtask brief.

Architect items that still hold back EPIC-001 tickets. When a decision lands, BA/PM writes the matching Given/When/Then into the ticket and re-checks the Definition of Ready.

Already in gf-arch3's scope (in progress):
- ADR-0016, the Node 24 floor and the CI matrix. CAP-001 and CAP-004 already cite it.
- ADR-0006 field names for the stale thresholds and the `excess_must_be_labelled` default (owner decisions 13 and 14): CAP-010 (confirm before pull), CAP-046.
- The `positions add` command contract for owner decision 12, including the remaining cost basis after a partial sell: CAP-020.
- The minimum M0 agent-evaluation format, runner and location (owner decision 16): CAP-049.
- The ADR-0006/0007 rewording so a refused import writes nothing and names the `instruments set` command (owner decision 8): CAP-017 already carries the behaviour.
- Recording owner decision 11 (last known price flagged stale; never-priced excluded with coverage %): CAP-022 already carries the behaviour.

Not in any subtask's scope yet. Each needs a ruling:
1. Where the forced role-load setting lives and which values are valid (FEAT-008 behaviour table; design 9 suggests .capdesk/config.yaml): CAP-042.
2. The rule for what counts as a mention of a signal, decision or dossier id in `verify`: CAP-032 (off the exit path).
3. How Compliance records a verdict before an owner gate when nothing is submitted yet: on setup drafts in .capdesk/scratch/, and on an import dry run (setup gate 2 and the update gate). Owner decision 10 puts Compliance before every owner gate: CAP-037, CAP-038.
4. Which command writes an unknown for a missing price or FX into unknowns.yaml. compute is a read, but invariant 6 and ADR-0006 call it an unknown. It feeds the `unknowns=` ref and the M0 inbox: CAP-022, CAP-030, CAP-036, CAP-046.
5. Confirm the order `init`, `adapter generate`, then setup (ADR-0005 refuses adapter output without .capdesk/config.yaml): CAP-037, CAP-043.
