---
id: 20261206T220725Z-architect-design-decision-c8fa0489
kind: decision
by: architect-design
at: 2026-12-06T22:07:25.633Z
verified_by: 
confidence: high
refs:
  - memory-bank/30-architecture.md
supersedes: 
seal: sha256:c6f82fa05660b719d2767fc921e288dccfc8ce5c4a8aa9025f189c79142071e3
---

# gf-arch87: memory-bank/30-architecture.md refreshed

Changed (one file, memory-bank/30-architecture.md):
- _Updated:_ line set to 2026-12-06, architect-design, gf-arch87.
- Tech context: rewritten to point at the current ADRs. Node floor >=24.11.0 with later LTS lines supported (ADR-0016); toolchain, pins and licence gate per ADR-0001 as amended; routine CI on Node 26.x, Ubuntu and macOS, Node 24 on demand (CAP-125, ADR-0016); platforms Linux/macOS/WSL 2 (ADR-0016, NFR-13); audit step, remediation windows and 7-day release age (ADR-0029). The stale "Node.js 22+" and "pending the toolchain ADR" text is gone. The open-items pointer now says which §8 items ADRs close (O-1 M0 part, O-2, O-11 to O-14).
- Key components: status against main 43bc461. Built: src/core/book, policy, positions, prices, instruments, codes.ts/result.ts, src/cli, examples/book. Partly built: src/core/model (primitives only; maths, solvers, signals and screen not built), kit/ (charter, 5 roles, passive-core preset; no workflows or templates). Not started: src/core/context, src/core/artifacts, src/adapters. Candidate only: src/core/compute (CAP-022, c0900a9), positions import (CAP-017, 8c06b40). Added policy, positions, prices, instruments, compute.
- Decisions: ADR-0029 added (gf-arch83/84, accepted 2026-12-01); the CAP-125 ADR-0016 matrix change noted; ADR-0027 corrected from "proposed" to owner-approved 2026-11-27.

Verified from: git ls-tree/git show on main (43bc461) for src/, kit/, examples/, package.json, .npmrc (min-release-age=7), .github/workflows/ci.yml (two 26.x legs); git ls-tree on grugops/ticket-to-pr-CAP-022 (c0900a9) and grugops/ticket-to-pr-CAP-017 (8c06b40); ADR-0001, ADR-0016, ADR-0027, ADR-0029 Status/Decision text.

Nothing in the edit is UNKNOWN. Stale text found and left alone (out of scope, ADR edits not allowed here):
- ADR-0016 Status has no amendment line for the CAP-125 matrix change (2026-12-04). The Decision text was edited in place, and the gf-arch83/84 Status line still says "the matrix [is] unchanged".
- ADR-0002 line 7 (Status) and its golden-suite consequence (~line 957) still state the 24.11.0 / 24.x / 26.x matrix.
- ADR-0002 (~lines 784, 818) and ADR-0016 Alternatives ("Floor >=24.0.0 ... CI would not test the lowest version allowed") rely on routine CI running the 24.11.0 floor. Since CAP-125 it only runs on demand, so those "the CI matrix proves it" claims for the floor are no longer covered by routine CI. UNKNOWN - verify whether an on-demand Node 24.11.0 run has happened since 2026-12-04.
