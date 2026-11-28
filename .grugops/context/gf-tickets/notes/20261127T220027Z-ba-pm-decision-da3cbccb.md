---
id: 20261127T220027Z-ba-pm-decision-da3cbccb
kind: decision
by: ba-pm
at: 2026-11-27T22:00:27.826Z
verified_by: 
confidence: medium
refs:
  - CAP-015
  - EPIC-001
  - FEAT-003
  - ADR-0002
  - ADR-0006
  - ADR-0014
  - NFR-01
  - NFR-10
  - NFR-14
  - req:FR-02
  - req:FR-03
supersedes: 20261127T215526Z-ba-pm-decision-c0bda0d4
seal: sha256:952942acb36e562a660e33a9f584aa1bd105b8b291a7b4fb15b7bef9842f7300
---

Revised ticket (supersedes the first-cut note; revised after gf-arch2 published ADR-0009 to ADR-0015) CAP-015 "Position versions, heads and positions diff", memory-bank/plans/tickets/CAP-015.md (Workflow 03).

Column: Backlog. Size: M. Priority: P1. Epic: EPIC-001. Feature: FEAT-003.

Value: Positions must stay true over time: every version a full, immutable snapshot with origin and parent, and any two versions comparable (design section 9.2, invariant 2). Value: imports and manual changes have one store to write into, and the owner can see exactly what changed.

Scope: 4 items; out of scope: CSV import (CAP-016, CAP-017). `positions add` (CAP-020).

Acceptance: 6 Given/When/Then criteria, each with an observable outcome (see ticket).

NFR targets: NFR-01: 0 differing bytes between two runs on the same book, policy version and as-of, under different TZ, locale and clock, on Node 22/24/26, Linux and macOS; NFR-10: every validation failure exits 2 with a stable error code naming the file, line or field, and changes 0 bytes in the book (file hashes and ledger equal before and after); NFR-14: 0 core writes outside the book root; path traversal, symlinks out of the book and YAML custom tags refused; CSV formula cells kept as text.

Dependencies: CAP-005. CAP-007.

Readiness: Meets every Definition of Ready check. Held in Backlog only because Ready is at its WIP limit of 8 (riskiest and earliest tickets first). Move to Ready when a slot frees.
