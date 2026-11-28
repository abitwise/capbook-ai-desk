---
id: 20261127T220027Z-ba-pm-decision-96eeba4f
kind: decision
by: ba-pm
at: 2026-11-27T22:00:27.431Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - EPIC-001
  - FEAT-001
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
supersedes: 20261127T215525Z-ba-pm-decision-b3f44295
seal: sha256:a4bc4f44d4f4669fba32e0e8d0027f4b940e9bf77cf79f46270718d3f7824be0
---

Revised ticket (supersedes the first-cut note; revised after gf-arch2 published ADR-0009 to ADR-0015) CAP-007 "Book init, guarded writer, hash-chained ledger and git auto-commit", memory-bank/plans/tickets/CAP-007.md (Workflow 03).

Column: Ready. Size: L. Priority: P1. Epic: EPIC-001. Feature: FEAT-001.

Value: The owner's records must live in one private place that only the core writes, with every change recorded and committed, so nothing changes silently (design section 9, invariant 2). Every later write depends on this path. Value: one guarded writer that every command uses.

Scope: 5 items; out of scope: `doctor` (CAP-008). `ledger adopt` and the guarded-writer doctor scan, step 2a of ADR-0011 (CAP-009). Owner approval records on gated writes (CAP-012). The `monitor` profile (M2).

Acceptance: 8 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-03: 100% of stored artifacts carry `run` and `context_pack`; every manifest names each role's pack id; every core write has exactly 1 ledger entry; NFR-04: 100% of mutating commands refused under `readonly` (exit 2, book unchanged); every out-of-band change is reported by `doctor` with its code; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after); NFR-14: 0 core writes outside the book root; path traversal, symlinks out of the book and YAML custom tags refused; CSV formula cells kept as text.

Dependencies: CAP-005. CAP-006.

Readiness: All Definition of Ready checks hold. The pending out-of-band edit behaviour (SA-Q10 in gf-analysis) is split out to CAP-009 so this ticket does not wait on it.
