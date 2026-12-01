---
id: 20261201T062727Z-orchestrator-decision-d281df06
kind: decision
by: orchestrator
at: 2026-12-01T06:27:27.749Z
verified_by: 
confidence: high
refs:
  - CAP-103
  - NFR-15
  - ADR-0001
  - ADR-0006
  - 7b4d95b
supersedes: 
seal: sha256:e7a67a89e487a37cafaade6f49562e3d0b0d7d172da780e55508a2d0d667ce42
---

Owner rulings, 2026-12-01, verbatim reply: "pushed ; yes to part h and NFR-15".

1. Pushed local main 7b4d95b (integration batch 29: CAP-102, CAP-002, CAP-107, CAP-108 E-1). Verified: origin/main = 7b4d95b. Batch 29 moves to Done.
2. Part h APPROVED (ADR-0001 row "YAML parse work (P4)", part h, gf-arch75 note 4a1f7d75): nest 30, 50 under a pending `?`. It refuses the hand-placed ranges in gf-arch75 section 3. CAP-103 takes path A: one dev round (part h red first, calibration additions, the two G3 guard lines, the `yaml.ts:65` comment fix, its own five writer-pin literals), then QE re-check and Security/NFR. The gf-arch75 stopping rule applies.
3. NFR-15 path-A text APPROVED. It replaces the gf-arch73 path-A text. The Orchestrator applies it with <date> = 2026-12-01. The replaced Known-gap span goes to the NFR-15 history archive. The gf-arch76 `unknowns.yaml` Target sub-bullet (gf-plan79 note a8468479) fits under the 8192-byte budget without an archive move and is placed too.

No test line needs an owner name under path A (gf-arch75 section 6, item 3).
