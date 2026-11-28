---
id: 20261127T212828Z-ba-pm-observation-cf62a7e1
kind: observation
by: ba-pm
at: 2026-11-27T21:28:28.722Z
verified_by: 
confidence: medium
refs:
  - 2026-11-27-capbook-ai-desk-design.md
  - req:NFR-01
  - req:NFR-02
  - req:NFR-03
  - req:NFR-04
  - req:NFR-05
  - req:NFR-06
  - req:NFR-07
  - req:NFR-08
  - req:NFR-09
  - req:NFR-10
  - req:NFR-11
  - .grugops/factory.config.json
supersedes: 
seal: sha256:c89a88fa6428497ab6e0de8c8b0daa09e4e1c446235aa9ccbbccd2cf7e60b1bb
---

NFR targets and map, design section 14 non-functional requirements. Each NFR is mapped to features; none is orphaned. A target is quoted from the design where it gives a number. Where it does not, the target is marked UNKNOWN - verify; no target was invented.

- NFR-01 Determinism. Target: 0 differing bytes between two runs on the same book and policy version (computed output and context packs). FEAT-003, FEAT-004, FEAT-005, FEAT-009, FEAT-020, FEAT-026.
- NFR-02 Portability. Target: conformance passes on 5 of 5 harnesses, at most 3 attempts per scenario, count recorded. FEAT-008, FEAT-033, FEAT-035.
- NFR-03 Auditability. Target: 100% of artifacts cite a run manifest and context-pack hash; every signal and decision cites its inputs; enforced by verify. FEAT-005, FEAT-006.
- NFR-04 Safety. Target: 0 mutating core commands succeed under monitor (and readonly); doctor reports every out-of-band change. FEAT-001, FEAT-016.
- NFR-05 Quiet monitoring. Target: 0 new notifications on consecutive scans of an unchanged portfolio. FEAT-015, FEAT-018.
- NFR-06 Cost. Target: 0 model tokens in the daily scan, and unattended agent runs per week at most the configured cap. The default cap value is UNKNOWN - verify. FEAT-015, FEAT-019.
- NFR-07 Bounded context. Target: every pack within its budget after 3 simulated years. Budget values and units are UNKNOWN - verify (design section 18, left to the builder). FEAT-005, FEAT-031, FEAT-032.
- NFR-08 Privacy. Target: 0 telemetry, 0 network endpoints other than the configured price provider and notifier, secrets only from the environment. The test method is UNKNOWN - verify (Architect). FEAT-001, FEAT-017, FEAT-019, FEAT-036.
- NFR-09 Simplicity. The design says "few runtime dependencies" with no number. Target: UNKNOWN - verify (owner or Architect to set a number or accept it as a review criterion). FEAT-007, FEAT-036.
- NFR-10 Failure behaviour. Target: a validation failure changes 0 bytes in the book and the error names the failing field or file. FEAT-001, FEAT-003, FEAT-006.
- NFR-11 Owner time. Target: setup to first status pack in 1 session; a normal month under 30 minutes. The measurement method is UNKNOWN - verify. See also the conflict note in the open items. FEAT-007, FEAT-013, FEAT-036.

.grugops/factory.config.json nfr defaults:
- a11y_target WCAG-2.2-AA and availability 99.9% assume a web UI and a hosted service. Both are design non-goals, so they do not apply as written.
- perf_p95_ms 300 has no counterpart in the design.
Recommendation (Orchestrator/owner): reset or annotate the nfr block. Whether the CLI gets a latency target is UNKNOWN - verify (Architect). BA/PM did not change the config.
