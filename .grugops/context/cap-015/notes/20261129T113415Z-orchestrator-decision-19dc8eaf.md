---
id: 20261129T113415Z-orchestrator-decision-19dc8eaf
kind: decision
by: orchestrator
at: 2026-11-29T11:34:15.080Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - NFR-14
  - CAP-064
supersedes: 
seal: sha256:507cd7ab7d7ee0dca5f3fed01b429bcecf5a8ed428a0d42b5d494dfe4ec67ae1
---

Routing after Security/NFR cap-015-sec (note 20261129T113332Z-security-nfr-decision-de1895b0): PASS_WITH_RISKS at 9ad00c7; writer and lock, path safety, immutability and head integrity PASS; no required fix under block_on high. 2026-11-29.
- G1 MEDIUM and G2 LOW: NOT accepted; fixed now, as Security recommends (fix in store.ts: schema check on the built version, TypeError, snapshot-unchanged test; freeze or copy the NO_CHANGE warning). Tech Lead subtask cap-015-tl9 plans the small task; then the senior engineer on the stacked branch; then a Security delta of that diff.
- Accepted under the owner's delegation (owner note 20261129T100240Z-orchestrator-decision-ecadf64c, decision 1; low/info only; risk owner Olger Oeselg): N2 LOW (a write fault moves the head before the version exists; fix in the writer, immutable files first; deadline M0 release or first unattended run); N3 LOW (a planted 233-digit version number makes every store fail; availability only; deadline the N1 trigger); N4 LOW (state.yaml with many extra keys, no readBookFile size cap; deadline the S2 deadline extended to the first CLI caller of readHeads or readVersion); G3, G4 informational.
- Writer residual wording (CAP-064 trigger (a)): name applyChangesOrUnchanged and any wrapper; fix in onLockedBook covering both entries. BA/PM places this and the N2-N4 deadlines (subtask gf-plan27, after gf-plan26).
- Compliance: CAP-015 is the first code that writes holdings (financial data), which triggers the Compliance Officer per its activation rule (compliance_regime is empty). Subtask cap-015-comp.
CAP-015 stays In Security/NFR until the G1/G2 fix is planned; Ready for UAT needs CAP-007 on main, a rebase with a green gate, and the Compliance result.
