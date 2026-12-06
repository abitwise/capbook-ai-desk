---
id: 20261129T191125Z-orchestrator-decision-02868b88
kind: decision
by: orchestrator
at: 2026-11-29T19:11:25.145Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - ADR-0001
  - CAP-010
supersedes: 
seal: sha256:2f2c5e422847250dade6c38927eeda8f87f349f6e1c7df0891e5268db6154cd5
---

Routing after gf-arch43 (Architect note 20261129T191031Z-architect-design-decision-5a17f749), 2026-11-29.
Accepted: the owner-approved P1 and P2 ADR text (ADR-0001, ADR-0006, ADR-0026) and the NFR-15 update.
- The VERSION_TOO_LARGE hint gained ", or the whole policy" so one hint fits `policy set`. The owner approved the code and message, which are unchanged; this is a wording fit, accepted.
- The alias check is placed after the surrogate check ("gf-arch43, correction"), so the merged CAP-072 tests stay unedited. This is placement only.
Two tickets, as the Architect recommends: BA/PM cuts CAP-074 (P1, the version write cap, XS-S) and CAP-075 (P2, aliases refused in every book file, XS) from the note's criteria (subtask gf-plan47).
Order with CAP-010, which is in development and was cut from a5ee32c before this ADR text existed. The running engineer cannot be re-briefed. So the Architect's fallback applies:
- if CAP-010 touches src/core/model/yaml.ts for the gf-arch42 policy alias refusal, it may build a seam or a conditional check. Then CAP-075 makes the check unconditional, removes any seam, and keeps only the caller tests;
- whichever of CAP-010 and CAP-074 merges second drops its duplicate VERSION_TOO_LARGE registration and sets the code count to the sum.
The CAP-010 QE and Security reviews check that CAP-010's VERSION_TOO_LARGE matches the gf-arch39 owner-approved row exactly (message, hint, no fields, dry run).
Deadlines: CAP-074 before CAP-017 or CAP-020 is pulled. CAP-075 before the first of CAP-017, CAP-020 or CAP-011. Neither blocks CAP-010.
