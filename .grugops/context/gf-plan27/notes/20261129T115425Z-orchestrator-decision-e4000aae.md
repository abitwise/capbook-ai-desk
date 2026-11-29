---
id: 20261129T115425Z-orchestrator-decision-e4000aae
kind: decision
by: orchestrator
at: 2026-11-29T11:54:25.272Z
verified_by: 
confidence: high
refs:
  - CAP-064
  - CAP-060
  - CAP-067
  - CAP-068
  - CAP-069
  - CAP-017
supersedes: 
seal: sha256:a903a66ecff142720db6dd12100fdf8bbc350f4ab8f3126cc0ade147f0eeb0fc
---

Placement after gf-plan27 (BA/PM note 20261129T115340Z-ba-pm-decision-39b0c2ee), 2026-11-29. Accepted: CAP-064 triggers (a)/(d) name applyChangesOrUnchanged and wrappers, fix in onLockedBook (DoR PASS); N2, N3 into CAP-060 (now M, depends on CAP-015, DoR PASS); N4 into new CAP-067 (gf-arch32 values, S, P1, DoR PASS, waits for CAP-015 merge; hard prerequisite for CAP-017, CAP-020, CAP-062, conditional for CAP-010); C1 and C5 disclosure into new CAP-068 docs/privacy.md (S, P2, DoR PASS); C5 source rule into CAP-017 criterion 26; C4 into new CAP-069 (S, P2, DoR NOT READY: Architect subtask gf-arch34, not urgent); CAP-017 now depends on CAP-064, CAP-065, CAP-067. Orchestrator call: N4 stays in follow-up CAP-067 (keeps the CAP-015 fix small); pull CAP-067 right after CAP-015 merges. Rows for CAP-067, CAP-068, CAP-069 placed in Backlog (Ready is at its 8/8 limit). Security confirms the N4 deadline reading at the first matching ticket review. Small follow-up for BA/PM later: CAP-066 out-of-scope line can point to CAP-067.
