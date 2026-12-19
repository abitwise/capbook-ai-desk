---
id: 20261219T003111Z-orchestrator-decision-421bb933
kind: decision
by: orchestrator
at: 2026-12-19T00:31:11.275Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - 7ba7f2e7
  - cda6f298
supersedes: 
seal: sha256:9829a8b9c17baa6cddb22f0ab1556019156c0bba52198600228286188ad143c4
---

Routing: one-line test fix on CAP-160.

**Fault.** The batch 54 T2 fails in `test/build/invisible-chars.test.ts`: `test/build/gate-tier-160.test.ts` line 510 holds a raw U+2028 and a raw U+2029 (from 06315ca2). The review named it as INFO (cda6f298, finding 4).

**Task.** In /tmp/capdesk-cap160-qe, on `grugops/qe-CAP-160` (7ba7f2e7), write the two characters as the escapes `\u2028` and `\u2029`. The string values stay the same. Change nothing else; do not touch the guard or its list.

**Tests.** On core 0: `test/build/invisible-chars.test.ts`, `test/build/gate-tier-160.test.ts`, then eslint and prettier on the file. Show that line 510 gives the same values before and after. The batch 54 gate may still hold the suite lock: these are light files and may run beside it.

**Hand-back.** One note in this context (`cap160-fix6`), written from the main checkout, with the new head. Then run `claim.js done cap160-fix6` there. Do not push or merge.
