---
id: 20261129T170836Z-orchestrator-decision-1f6ed03f
kind: decision
by: orchestrator
at: 2026-11-29T17:08:36.364Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - CAP-015
supersedes: 
seal: sha256:00d5bafaedcafea0ed173b112f5c989b860c99dab755ee25605e42004faf9dee
---

CAP-072 plan accepted under the owner's delegation, 2026-11-29. Tech Lead note: 20261129T170745Z-tech-lead-decision-d9a59990. Sum 9, senior, 7 tasks. Moved Ready -> Ready for Dev.
Order: CAP-015 merges first. One CAP-015 test (test/core/positions/version.test.ts, "writes a lone surrogate in an account id ... round-trips") reads back a lone surrogate, and CAP-072 now refuses that. If both merged with no edit, main would go red.
T6 is accepted as a declared planned test change. It keeps every write-side assertion; only the read-back assertion becomes the FILE_MODIFIED refusal, and the case is retitled. It is committed alone. checkpoints.test_integrity is `block`, so this needs a human acknowledgement. The owner told the Orchestrator to decide (note 5f3bcc59), so the Orchestrator acknowledges it now. It goes into the owner report as a veto point before CAP-072 merges.
Start rule: CAP-072 is pulled into development once CAP-015 is on local main. CAP-015 enters In UAT, and merges, once the owner pushes batch 5 and CAP-007 and CAP-052 close.
Security/NFR re-check after QE: (1) confirm R-066-1 is closed; (2) rate CAP-015's serializeVersion writing a lone surrogate built in code, which the read now refuses; (3) rate CAP-012's `--approval` text reaching the ledger unchecked.
