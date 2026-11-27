---
id: 20261127T220557Z-architect-design-decision-0bbf6341
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.176Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - ADR-0016
  - ADR-0017
  - ADR-0018
  - NFR-01
supersedes: 
seal: sha256:9af40049b8f9bf9f6cd359b7af21c992d52d3dd44d2198e62c575b4eeb02ecbd
---

ADR-0002 amended (determinism and numbers). File: memory-bank/50-decisions/ADR-0002-determinism-enforcement.md. A Status paragraph was added, and rule 6's CI bullet is marked.

- Rule 6: the CI versions are now the ADR-0016 matrix (Node 24.11.0 on Linux; 24.x and 26.x on Linux and macOS).
- Rule 5, via ADR-0018: a value the core STORES, such as a trade's cash change, is computed exactly on decimal strings with src/core/model/decimal.ts (BigInt, no dependency, natural scale, no rounding). Binary64 stays for reported figures, rounded once at output. The M1 solver rounding ADR is still owed, and decimal.ts is a candidate base for it.
- ADR-0017: ages in days are computed from ISO dates by a civil-day count, never from the clock.
