---
id: 20261129T210941Z-orchestrator-decision-3306dc66
kind: decision
by: orchestrator
at: 2026-11-29T21:09:41.128Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:411171927aba1d6362824b886147f6c15538d134cc910f91b569c44ad813e116
---

CAP-075 fix round 2 routed, 2026-11-29. Tech Lead amendment ee180d2d accepted. Sum 7, mid. Same branch, on top of 54d18ea.
The design:
- Gap 6: one RangeError-only guard around the whole of parseBook (it replaces the toJS guard).
- Gap 5: a fourth visit pass that refuses an anchor name yaml's writer rejects, only for a node strictly inside a collection key. The reason is fixed, `an anchor name in a map key holds whitespace or a control character`, with the line; the anchor text is never echoed.
- Fuzz evidence: 1.06M texts and a deep scan, 0 throws. Every new refusal was refused at a5ee32c, so no file main accepts is refused.
In parallel:
- Architect gf-arch47: the ADR-0001 aliases-row correction line (the "anchor with no alias is accepted" exception, marked "(gf-arch47, correction)"). It is a correction, not an owner rule change, because a5ee32c refused all these files.
- Engineer cap-075-dev3: T8-T10. If the Architect rewords the reason, only the test constant changes.
- BA/PM gf-plan53: criterion 7 widened, new criterion 8, the scope exception, and the NFR-10 and NFR-14 lines.
Owner question K1/K2 gains new evidence (gap 7): keys nested inside keys make yaml's toJS far slower than linear (1 KB 11 s; 1.6 KB 86 s, accepted). Already present at a5ee32c; no NFR sets a CPU limit. K1 would close it.
