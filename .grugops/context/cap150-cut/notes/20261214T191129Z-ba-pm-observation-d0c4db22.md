---
id: 20261214T191129Z-ba-pm-observation-d0c4db22
kind: observation
by: ba-pm
at: 2026-12-14T19:11:29.925Z
verified_by: 
confidence: high
refs:
  - CAP-150
  - CAP-153
  - CAP-154
  - EPIC-001
  - NFR-15
  - ADR-0001
  - 61c2e70f
  - 3cc07287
  - 03b48cc1
  - 46ae495b
supersedes: 
seal: sha256:ac3a2d68a99ca0b27deefb7825d2e8328758f472fa14d5ce3d32ada3bc0a3106
---

BA/PM cap150-cut, 2026-12-14: owner decision 61c2e70f recorded on CAP-150, and two P1 children cut. Both wait for the Architect's design (pending ADR-0035, subtask cap150-arch); no ADR decision is assumed.

- CAP-150 (parent, stays in Ready): one core kept (ae6bfbfd, 9ee91abd stand; AGENTS.md line 83 unchanged); brief options B and C chosen (3cc07287); the 1200 s target re-scoped to the per-ticket gate T1; the 2-core option (1a696d9c, on hold in 0a78bc8b) dropped; S4 not chosen. Criterion 1 reworded: T1 at most 1200 s on one core with CAP-151 to CAP-154 merged and the cache warm; T2 (batch full run) recorded cold and warm, not held to 1200 s. OQ-150-1 and OQ-150-3 answered.
- CAP-153, S3 shared fixture cache: Backlog, size L provisional. Ready is full (8/8 with CAP-154), and it is sequenced after CAP-151 and CAP-152, which edit the same heavy files. 9 criteria: the T1 file set at most 1200 s warm; equal fixture sha256 cold, warm and base; a guard test that every key input change rebuilds and that a builder import outside the key turns it red; every heavy file classified as cache user or not; test counts unchanged; NFR-15 and the ADR-0001 harness kept; mutants red on a warm cache; E-lines signed by the owner.
- CAP-154, T1/T2 tiers: Ready (8/8), size M. 11 criteria: T1 at most 1200 s on one core (warm cache; cold, triggered T1 and T2 recorded); a deterministic selector with pinned outputs; a trigger guard that classifies every heavy file and fails when a calibration input is not on the trigger list; test counts unchanged (T1 = T2 minus the calibration set, named in the gate record); skip guard and N = 0 in T1; T2 unchanged in the CAP-099 form; owner-signed AGENTS.md text for line 93 ("No filter in the gate run") and line 96 before T1 is used and before merge; E-lines signed.

Flag for the Orchestrator and the Architect (OQ-154-2, R-153-1): without S4, T1 after CAP-151 and CAP-152 is about 1230 to 1255 s (03b48cc1 section 4; brief 3cc07287 option B), a miss. The 1200 s target rests on a warm cache (about 1095 s). If ADR-0035 puts the cache where the AGENTS.md full reset before a gate run clears it (node_modules), every T1 gate is cold and misses 1200 s. That is an owner choice: whether the reset keeps the cache, or whether the target holds for a warm T1 only. UNKNOWN - verify until ADR-0035. OQ-154-3: whether T1 without the calibration set conflicts with the "never skipped" header and NFR-15 wording is for ADR-0035 to state; no text changes by default.
