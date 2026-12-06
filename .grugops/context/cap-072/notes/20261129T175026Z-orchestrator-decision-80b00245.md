---
id: 20261129T175026Z-orchestrator-decision-80b00245
kind: decision
by: orchestrator
at: 2026-11-29T17:50:26.587Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - 6c91658
supersedes: 
seal: sha256:b50d6ebe836efb8932cdfb619b2bb564b91dc18291fa00555d9167a80668b7c6
---

CAP-072 M4 round, Orchestrator ruling on the engineer's perf finding, 2026-11-29 (engineer note 20261129T174930Z-software-engineer-decision-37ea6a51; head 6c91658).
Finding: the round-trip adds a third canonicalJson pass per write, alongside makeEntry's hash and appendEntry's entryLine. With a 1 MiB approval instruction that costs about 380 ms unloaded. The existing test test/cli/approval-qe.test.ts "exactly 1048576 bytes of valid UTF-8 is accepted and stored verbatim" then went over its 5 s budget at load 6.8: 2682 ms in the baseline full run, 1285 ms alone. A new flaky test may not be merged: the gate must be green, and CAP-071 just fixed the last one.
Ruling (a Tech Lead-level move under the owner's delegation; it keeps the plan's intent and Security's placement rule):
- appendEntry gains an optional third parameter `line: string = entryLine(entry)`. writeChangeSet passes the line it already built and read back. So the append writes the exact bytes that were checked, and canonicalJson runs no more often than before CAP-072.
- The check stays before the first byte. Nothing moves into makeEntry or appendEntry except that optional parameter, which takes the line and does not check it.
- No existing test changes; current appendEntry callers pass two arguments.
- A new test pins that appendEntry writes the passed line verbatim, and that writeChangeSet appends exactly the line it read back.
- The engineer measures the 1 MiB test in a full run before and after, and reports both times.
Engineer subtask cap-072-dev3 (senior), on top of 6c91658.
