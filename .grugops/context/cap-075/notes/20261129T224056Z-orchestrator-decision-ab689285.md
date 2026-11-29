---
id: 20261129T224056Z-orchestrator-decision-ab689285
kind: decision
by: orchestrator
at: 2026-11-29T22:40:56.094Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - NFR-14
supersedes: 
seal: sha256:19db583b0933094fb662e053e7d8a93cea497f376208c2bf315694e0f670a690
---

CAP-075 after Security (note 43a36607, BLOCKED on an owner ruling), 2026-11-29. The CAP-075 diff itself has no defect: criteria 1-8 hold, alias expansion is impossible, and no refusal leaks file text.
Owner decisions needed (both HIGH, outside the Orchestrator's delegation):
- R1 HIGH, already present at a5ee32c: a map key that is a list or map makes doc.toJS() (yaml stringifyKey) super-linear. 3-4 KB files take 5-30 s; a native zone allocation failure falls outside the heap limit. A depth limit does not fix it. Proposal K1: refuse the first list-or-map key (`a map key is a list or map`, with line) before toJS. It replaces the criterion 8 key-anchor pass, refuses no core-written file and no file any reader accepts today, and is a rule change (Architect line plus owner).
  - (A) fold K1 into CAP-075 now. Security and the Orchestrator recommend this.
  - (B) accept R1 time-boxed and cut K1 as its own ticket, merged before the first of CAP-010, CAP-011, CAP-017, CAP-020 or any book-opening command.
- R2, default HIGH, Security proposes MEDIUM, already present: yaml's duplicate-key check is quadratic (64k keys 23 s; CPU only). K1 does not close it. The owner confirms the downgrade or not. Either way it goes to a hardening ticket with K2.
Accepted under the delegation (LOW): the RangeError-only guard; gap 2 (stderr warning; `logLevel: "error"` silences it, `"silent"` must never be used); gap 3 and the tab-in-anchor case; the INTERNAL_ERROR residual.
CAP-075 stays in In Security/NFR, blocked on the owner. Condition for CAP-010's rebase: drop parseBookNoAliases and its alias-resolving parse in master.ts.
