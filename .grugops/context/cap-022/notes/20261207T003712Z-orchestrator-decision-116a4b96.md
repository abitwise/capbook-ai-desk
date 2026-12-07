---
id: 20261207T003712Z-orchestrator-decision-116a4b96
kind: decision
by: orchestrator
at: 2026-12-07T00:37:12.387Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
supersedes: 
seal: sha256:33518308cff9bb735d5ad4898b2053bb6b4f9243c7ad7d704001c104cfdc79bd
---

# cap-022-ba6 brief: follow-up ticket for G-QE3-1, and criterion 33 wording

Sources: QE d13d5f69; Security/NFR 5e606e80, 00327148; Orchestrator decision (G-QE3-1 accepted LOW until the follow-up lands).
1. Cut CAP-129 in Backlog (EPIC-001, FEAT-001; P2 unless you argue otherwise; size by your rubric): the out-of-band scan hashes each ledgered file from the single listing it already has (as readListedFile does), so a book-opening command lists each folder once; messages, order and codes byte-identical; the test pins the listing count, never the time. Optional scope items: doctor's per-file git calls (Security INFO), the file-kind check from the listing in readLatestPrices (INFO 1). Put the Security/NFR measurements table in its test notes as indicative. Add it to board.md Backlog after CAP-128.
2. CAP-022: make criterion 33 say it concerns compute's own reads (core level); the CLI end to end includes the scan, tracked by CAP-129. Add a scope/dependency pointer to CAP-129. Keep CAP-022 under 65,536 bytes (archive verbatim if needed). Do not move CAP-022's column.
Run trace-render and state-check before handing back.
