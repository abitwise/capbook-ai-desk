---
id: 20261129T115536Z-orchestrator-decision-37f3ec71
kind: decision
by: orchestrator
at: 2026-11-29T11:55:36.647Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - CAP-017
  - CAP-007
supersedes: 
seal: sha256:0270410737df3a12c3e3e7371dd6c1fd3ab4fe8f1c2e8582429435792f0df988
---

Security/NFR delta cap-015-sec2 (note 20261129T115450Z-security-nfr-decision-0e7af8cd): PASS_WITH_RISKS at 28371f6; G1, G2 closed; Compliance C3 holds; N2-N4 and the CAP-064 trigger unchanged; Security void-ed its condition to re-rate G1 high. I1 is a product rule (CAP-016/017/020), not a security defect. 2026-11-29.
Accepted under the owner delegation (owner note 20261129T100240Z-orchestrator-decision-ecadf64c; low only; risk owner Olger Oeselg): I3 LOW: an import origin.account may differ from the change account, so ADR-0021 rule 7 FAIL counting could hit the wrong account; unreachable today; fix in buildScoped (fixed TypeError + test); deadline before CAP-017 merges; carrier CAP-017 (BA/PM subtask gf-plan29, which also points CAP-066 out-of-scope at CAP-067).
Move: CAP-015 In Security/NFR -> Blocked. Reason: dependency, CAP-007 must be on main (owner accept + push), then rebase onto main with a green full gate; Security asks for no further review unless the rebase changes store.ts, version.ts or writer.ts beyond a clean replay. Then Ready for UAT. Owner who clears it: Orchestrator after CAP-007 merges.
