---
id: 20261129T190127Z-orchestrator-decision-2552680b
kind: decision
by: orchestrator
at: 2026-11-29T19:01:27.659Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - ADR-0001
  - ADR-0026
  - CAP-010
supersedes: 
seal: sha256:33e99dd5fc2a4862bf2b04bb8b89a5fd5371160e195e2b976b2d5bca09307874
---

Owner decisions (fifteenth set), 2026-11-29. Human: Olger Oeselg (owner). Owner's words, verbatim: "1. failed to push, current branch is not main: fatal: The current branch grugops/bootstrap-greenfield-capdesk has no upstream branch. ; 2. yes; 3. yes;"
1. Push: not done yet. A bare `git push` on the planning branch failed (it has no upstream). The Orchestrator told the owner to run `git push origin main`, which pushes local main 58227f0 from any checked-out branch. The Orchestrator does not push. origin/main is still afbe11c.
2. Yes to P1 (gf-arch39, note 20261129T174827Z-architect-design-decision-9e2b9f33): every version writer (storeScopedVersion, CAP-010's policy writer) refuses a version larger than VERSION_FILE_MAX_BYTES (the 16 MiB read bound). It exits 2, writes nothing, the dry run included. Proposed code VERSION_TOO_LARGE, message `the new version would be larger than 16777216 bytes`. This is an owner-made rule change. Next: the Architect amends ADR-0006 and ADR-0026, marked "(gf-arch39, owner-approved 2026-11-29)". BA/PM cuts the small writer-cap ticket (merged before CAP-017 or CAP-020 is pulled) and keeps CAP-010 criterion 23 (no longer conditional). CAP-010 start items 4 and 5 are met.
3. Yes to P2 (gf-arch42, note 20261129T183719Z-architect-design-decision-bdf9b805): YAML aliases are refused in every book YAML file, not only input files. This is an owner-made rule change to ADR-0001's parse rule. Due before CAP-017, CAP-020 or CAP-011, whichever is first; it does not block CAP-010. Next: the Architect amends ADR-0001 (and any ADR that lists the parse rule), marked "(gf-arch42, owner-approved 2026-11-29)". BA/PM cuts the follow-up ticket.
