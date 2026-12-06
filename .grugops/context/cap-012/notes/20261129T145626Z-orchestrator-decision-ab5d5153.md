---
id: 20261129T145626Z-orchestrator-decision-ab5d5153
kind: decision
by: orchestrator
at: 2026-11-29T14:56:26.835Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-065
supersedes: 
seal: sha256:b563f50099b7a66baa157482a165598c15f211f5f9b76423c8138264769095f9
---

Merge condition from Security/NFR cap-065-sec (note 20261129T145534Z-security-nfr-decision-7b7e82ee), 2026-11-29: CAP-012 at c0aa96d rewrites the --json serialisation fallback stderr line with no label, which breaks owner-approved ADR-0007 gf-arch33 once CAP-065 lands. Planned order: CAP-065 merges first. CAP-012 then rebases onto it, and the conflict resolves to `  error: result could not be serialised: ${escapeValue(thrown)}\n`. CAP-065's tests catch a wrong resolution. CAP-012 criterion 18 still holds under that format (Tech Lead cap-012-tl2).
