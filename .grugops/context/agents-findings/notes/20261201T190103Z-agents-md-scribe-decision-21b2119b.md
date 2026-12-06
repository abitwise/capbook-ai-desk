---
id: 20261201T190103Z-agents-md-scribe-decision-21b2119b
kind: decision
by: agents-md-scribe
at: 2026-12-01T19:01:03.894Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
supersedes: 
seal: sha256:4295174bb2c28a503f1e96104ff501bd6e0992bf08e84bad5b226ab71dd6e632
---

AGENTS.md now records the owner's security-finding workflow (owner 2026-12-01, note e9d6d0bc, item 3) as a new "Security/NFR findings" subsection under Delivery, after the Trace line. No other rule changed.

- Flow: a Security/NFR finding goes to the Architect (structure or NFR questions) or the Tech Lead (planning). They plan the fix, and a Software Engineer fixes it.
- Routing: a finding directly related to the ticket under review goes back with that ticket, which returns to In Development. A finding not directly related gets a new ticket, cut by BA/PM.
- Record: while human_admission is off, the note tooling cannot admit a finding note (it needs a stamp; an empty or a human: stamp is refused, W3). The finding's text travels in the ticket (Board notes, and the plan or fix section) and in the review's scratch body. The reviewer's hand-back is the record.

Applied first to CAP-011 (F1/F2 went back with the ticket; note cfd8f0fb). AGENTS.md is 8 lines longer (17609 bytes) and stays well under the 32 KiB cap.
