---
id: 20261127T220557Z-architect-design-decision-c30c758e
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.317Z
verified_by: 
confidence: high
refs:
  - NFR-13
  - memory-bank/plans/nfr/NFR-13.md
  - memory-bank/plans/nfr-catalog.md
  - ADR-0016
  - EPIC-007
supersedes: 
seal: sha256:d3262e2365be50689502fe2d9e7ac79559bb9b2b32b6ea8855cb53d261b6262e
---

NFR-13 Platform support, target amended per owner decisions 2 to 4 and ADR-0016. File: memory-bank/plans/nfr/NFR-13.md; its index line in memory-bank/plans/nfr-catalog.md is updated.

- Target: engines >=24.11.0. The full suite passes on Node 24.11.0, the latest 24.x and the latest 26.x (LTS since 2026-10-28), on Linux and macOS.
- Windows through WSL 2 is supported as Linux. Native Windows is not in the first release; it comes later, at coding-agent CLI parity. Stored book paths are POSIX and core-created names are Windows-safe now.
- Verified by: the GitHub Actions matrix (5 jobs) and a unit test on layout name patterns. A book on a Windows-mounted WSL drive is UNKNOWN - verify.
- Owner unchanged: tech-lead.
- Catalog line: "portability: core passes on Node >=24.11 (24 LTS) and 26 LTS, Linux and macOS; Windows via WSL".
