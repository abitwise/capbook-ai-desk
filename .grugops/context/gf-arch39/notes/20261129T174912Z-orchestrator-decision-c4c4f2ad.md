---
id: 20261129T174912Z-orchestrator-decision-c4c4f2ad
kind: decision
by: orchestrator
at: 2026-11-29T17:49:12.811Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - CAP-067
supersedes: 
seal: sha256:ae5b7e44c78b37ee7ace9893330ab1fba49a5e976ea9e9d8ac8b1d079024d518
---

Routing after gf-arch39 (Architect note 20261129T174827Z-architect-design-decision-9e2b9f33), 2026-11-29.
Accepted as a correction within the gf-arch32 amendment clause: the read bound stays 16777216 bytes, and CAP-067 criterion 4 changes from 4 MiB to 6291456 bytes per single input, with three shapes. No behaviour changes. The ADR-0006 diff adds 12 lines, each marked (gf-arch39). BA/PM gf-plan41 applies the wording to CAP-067. After the CAP-067 engineer finishes, the test threshold and shapes are aligned in a follow-up commit if they differ.
Proposal P1, the version write cap, is NOT decided by the Orchestrator. It is a rule change: a new product limit and a new code, VERSION_TOO_LARGE. The owner's "decide best recommendations" (note 5f3bcc59) answered four named questions and is not read as a standing grant for new rule changes. P1 refuses nothing today, because no CLI command reaches a version writer, and nothing in flight needs it. It blocks CAP-017, CAP-020 and CAP-010's `policy set`. So it is queued as an owner question, with the Orchestrator's recommendation: yes, as the Architect proposes (same principle as CAP-072/M4: the core never writes what its own read refuses).
Security/NFR observation to carry: one version parse at the 16 MiB bound holds about 1.1 GB of heap. It goes to the CAP-067 Security review.
