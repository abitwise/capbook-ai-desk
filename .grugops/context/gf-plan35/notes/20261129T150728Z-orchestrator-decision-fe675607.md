---
id: 20261129T150728Z-orchestrator-decision-fe675607
kind: decision
by: orchestrator
at: 2026-11-29T15:07:28.419Z
verified_by: 
confidence: high
refs:
  - CAP-070
  - CAP-071
  - CAP-008
supersedes: 
seal: sha256:1b6d1aa9278472b86cdb6eab1237613b617c217754ca75d62bc7cf8deb4fe9f5
---

Routing after gf-plan35 (BA/PM note 20261129T150641Z-ba-pm-decision-96e60e47), 2026-11-29. All seven items accepted: CAP-012 size M; the CAP-012 criterion 18 and CAP-065 criterion 9 cross-reference; the CAP-065 clarifications (criterion 8 names init-escape-qe5; Scope docs span `  stack: <part>`); the CAP-064 path-trigger wording per Security; CAP-010 criterion 21 for R-a; the CAP-017 stale sentence. New: CAP-070 (R-066-2, XS, P2, DoR PASS) in Backlog until CAP-066 merges. CAP-071 (contract-qe-r2 30 s budget, XS, P1, DoR PASS) moved Backlog -> Ready (Ready 8/8).
Decision on BA/PM's question (CAP-070 vs CAP-008): CAP-070 merges before CAP-008. It is XS, its criteria stay in one place, and CAP-008 (senior, sum 10) keeps its scope. CAP-008's start rule gains CAP-070 on main. BA/PM gf-plan36 records that in CAP-008 Dependencies and adds Security's G1 deadlines from cap-012-sec (replay-helper kind and duplicate checks to CAP-010, adopt ids to CAP-011). gf-plan35 closed.
