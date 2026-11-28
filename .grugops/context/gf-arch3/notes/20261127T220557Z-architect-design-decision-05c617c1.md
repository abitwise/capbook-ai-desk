---
id: 20261127T220557Z-architect-design-decision-05c617c1
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.133Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - memory-bank/50-decisions/ADR-0001-toolchain.md
  - ADR-0016
  - NFR-13
  - CAP-001
  - CAP-004
supersedes: 
seal: sha256:9c3e0aaa265b1c85a2a76580136c32ebcfb56bee15669fe5650e5a9853025476
---

ADR-0001 amended (toolchain). File: memory-bank/50-decisions/ADR-0001-toolchain.md. Owner decisions 2 to 4, via ADR-0016.

- The "Runtime floor" row (>=22.13.0) is marked superseded: the floor is now >=24.11.0.
- The "CI" row's Node 22/24/26 matrix is marked superseded by the ADR-0016 matrix (24.11.0, 24.x, 26.x).
- GitHub Actions is confirmed as the CI host; the earlier UNKNOWN - verify is resolved.
- The Consequences bullet about raising the floor is marked superseded.
- Every other row is unchanged: TypeScript ~6.0.3, vitest 5, ESLint 10, yaml and zod as the only runtime dependencies, and the licence gate.
