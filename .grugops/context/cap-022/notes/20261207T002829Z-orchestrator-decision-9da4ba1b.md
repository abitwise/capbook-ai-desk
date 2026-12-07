---
id: 20261207T002829Z-orchestrator-decision-9da4ba1b
kind: decision
by: orchestrator
at: 2026-12-07T00:28:29.928Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-022.md
supersedes: 
seal: sha256:1c926b8446fc447435e1eca52fad397657005a086f5f9820b96183b7cd858b70
---

# cap-022-sec2 brief: Security/NFR delta on R-022-2 at 5636c17e

QE PASS (claim bf0369a9; notes b586cc8a, 8ffa950f, 1e64bf5f, d13d5f69). Owner decision d21d5905: R-022-2 fixed in CAP-022; R-022-1 accepted; compliance covered by CAP-068.
Delta scope:
1. R-022-2: is it closed by T1 (52d272f7, compute's own prices read now lists prices/ once; criterion 33 at core level)?
2. QE gap G-QE3-1 (d13d5f69): end to end, `capdesk compute` still re-lists prices/ per ledgered prices file, through the pre-existing out-of-band scan (src/core/book/scan.ts:218 -> hashBookFile -> locate, src/core/book/read.ts:288); ~6.1 s of 10.6 s at 7300 files, quadratic. Rate it and route it per the AGENTS.md Security/NFR findings rule: directly related to CAP-022 (returns with the ticket) or not (a new ticket by BA/PM). Say whether ADR-0017 decision 14 "once" is met at command level, and whether it also hits other read commands (doctor, policy, positions).
3. The fix and merge (225cc9a5 with CAP-017): any new security or NFR risk in src/core/prices/file.ts (readListedFile path: links, non-regular files, size cap, permissions; QE probes in scratchpad qe3/probes).
No full gate re-run needed (QE ran it at 5636c17e); bounded probes only.
