---
id: 20261127T213707Z-architect-design-claim-f0fc7376
kind: claim
by: architect-design
at: 2026-11-27T21:37:07.515Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - WF-00
  - O-15
  - .grugops/factory.config.json
supersedes: 
seal: sha256:2ded1b5517144790767766c945b1083dd551848c4e815a572ad22826b3d0b68b
---

O-15 config fit — PROPOSAL only, for the Orchestrator to put to the owner. .grugops/factory.config.json was NOT edited.

Fit for a local, hostless CLI:
- Keep: quality.mandatory_gates [lint, typecheck, unit, build] and coverage_threshold 0.8 (ADR-0001 makes all four real); quality.ui_e2e "ui-or-critical-path" (no UI, so critical path = CLI golden files); security.block_on high; production_requires_human_confirmation true (must stay true).
- nfr.perf_p95_ms 300 — does not apply (no request path or server). The design sets no CLI latency target; propose removing it or replacing it only if the owner states one. Not invented here.
- nfr.availability "99.9%" — does not apply (nothing hosted, NFR-09). Propose removing or marking not applicable.
- nfr.a11y_target "WCAG-2.2-AA" — WCAG targets web content; there is no UI. Propose removing or marking not applicable. Whether the config schema accepts an absent/"n/a" value is UNKNOWN - verify against agent-factory/config/factory.config.md.
- environments ["dev","staging","prod"] — there is no staging. Propose ["dev","prod"], where "prod" means publishing a release (npm and/or GitHub release, channel decided in O-7), so the Release Manager's human-confirmation step still guards publication.
- security.asvs_level L1 — ASVS is web-oriented; harmless at L1, most items not applicable. Keep unless the owner prefers to drop it; NFR-08 and NFR-14 carry the real security targets.
