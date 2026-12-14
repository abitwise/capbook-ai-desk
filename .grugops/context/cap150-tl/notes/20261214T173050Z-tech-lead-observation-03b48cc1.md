---
id: 20261214T173050Z-tech-lead-observation-03b48cc1
kind: observation
by: tech-lead
at: 2026-12-14T17:30:50.885Z
verified_by: 
confidence: medium
refs:
  - CAP-150
  - NFR-15
  - ADR-0001
  - vitest.config.ts
  - 8a325ce0
  - 6480e86e
  - .grugops/context/cap150-tl/runtime-analysis.md
supersedes: 
seal: sha256:b1be511d92446886cb4f8e80906b7f83c2521c6e3194ef4a7f6eeb4cf6cc9a42
---

Tech Lead runtime analysis for CAP-150 (read only; report `.grugops/context/cap150-tl/runtime-analysis.md`). Basis: gate-b47r1c vitest.json and vitest.log (eb430dec, one core), plus one bounded micro-benchmark on core 8. Savings are estimates, `UNKNOWN - verify` until measured on the branch.

**Baseline corrections**
- vitest.json file times omit `beforeAll` time. Log totals: heavy 1869 s (not 1826 s), light 429 s, wall 2359 s. Hidden builder time: parse-work-write about 22 s, run-heap about 16 s.
- Heavy ran FIRST under vitest 5.1.2, against ADR-0001 gf-arch72 rule (2). It also ran one file at a time; `maxWorkers: 2` was not in effect.

**Where heavy time goes**
- The heap children themselves take only about 856 s.
- About 1010 s is parent and builder work:
  - C1: repeated full-text counts. Calibration counts 4 times where 2 prove the boundary; prices-heap counts one 15 MB text 5 times.
  - C2: counting and serializing in the vitest worker under v8 precise coverage. Measured 2.3 to 2.4x slower for parseWork.
  - C3: one canonical cash version, master and prices file re-solved in 6 or more files.
  - C4: positions-import-heap builds its dense head with 14 incremental `storeScopedVersion` calls, about 135 s of its 153 s builder.

**Fixes**
- S1 (dedupe counts) and S2 (count in a plain child) are test-only with no owner item. Together they save about 540 s, taking heavy to about 1330 s and the full one-core run to about 1820 s.
- S4: hand-place the positions-import head, about 135 s. Needs an owner item, because CAP-123 criteria 1 and 2 say "through storeScopedVersion".
- S3: a content-addressed fixture cache, about 175 to 260 s on a warm cache. Needs an Architect ruling; a cache under node_modules is cold in the gate.
- Fewer calibration shapes weakens the evidence of record. Not recommended.

**Floor**
- With every heavy child kept, a full one-core run cannot go below about 1345 s. BA/PM's 900 s one-core target (OQ-150-1) cannot be reached without tiering, fewer shapes, or 2 cores (OQ-150-3). On 2 cores the full run is about 940 s after S1+S2.

**Tiers (one core)**
- T0, dev loop: light only, about 7 to 7.5 min (about 6.5 min after the light wins).
- T1, per-ticket gate: light plus the NFR-15 command and store heavy set. About 22.5 min today, about 20.5 min after S1+S2, about 18 min with S4 or a warm S3.
- The calibration set is path-triggered in T1. It joins only when the diff touches yaml.ts, escape.ts, the yaml version, tsconfig.build.json or Node; then add about 590 s.
- T2, batch full run: about 30 min after S1+S2 (39 min today).
- T1 needs an owner item on the gate form: AGENTS.md "No filter in the gate run" (R-1/CAP-099), and the NFR-15 "never skipped" wording. CI stays a full `npm test`.

**Light top 20 (195 s)**
- Cheap wins about 20 to 25 s: smaller yaml-key controls, a shared NFR-01 TZ matrix, and the determinism helper's timeout case.
- The two 10 s git-kill waits need a product timeout seam (Architect).
- The race-round tests (about 33 s) belong in the batch tier.

No E-lines proposed. No code edited.
