---
id: 20261130T103757Z-orchestrator-decision-7c9aeb91
kind: decision
by: orchestrator
at: 2026-11-30T10:37:57.134Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - CAP-097
  - CAP-095
  - CAP-088
supersedes: 
seal: sha256:7a1e06b7e9275945aa9d8fea99c591b493dd13edf23cf70fdf944fd70d063669
---

Owner decisions, 2026-11-30 (verbatim: "1. pushed ; 2. i think i did not create it, but it was derived, but yes ; 3. yes; 4. yes").

1. Push: origin/main is 3c2a883 (batches 20-23). CAP-009, CAP-077, CAP-075 and CAP-095 are on origin and move In UAT -> Done; CAP-088 closes as absorbed (built in CAP-009 C1). CAP-009 R1 HIGH (positions diff reachable on origin) is closed on origin.
2. Proposal A: yes. `ledger adopt` accepts a new strategy.md. The owner's correction: the strategy.md in question was not hand-created by the owner but derived (written by something other than a capdesk command); the ruling covers an out-of-band strategy.md however it was produced. CAP-097 carries it (BA/PM folds it in).
3. CAP-097 test sign-off list: yes, by name, exactly the list in the CAP-097 ticket (adopt.test.ts 47/112/141; ledger-adopt.test.ts 85; cap009-qe.test.ts 322/332; out-of-band-write.test.ts 67; rule-f.test.ts 59; cap009-cap082.test.ts 59/62/64/66; doctor.test.ts 582; cap008-doctor-qe2.test.ts 49; doctor-unsearchable.test.ts 41/43; positions-diff.test.ts 93/99). Covers those lines only; any other existing-assertion change still comes by name.
4. runIf(linux) counts as a skip: yes. doctor.test.ts:704 and read-walk.test.ts:333 must run on every platform or be rewritten so they do (no platform skip); plus a follow-up: a runtime skip/todo reporter so a runtime skip fails the gate. BA/PM cuts the ticket.
