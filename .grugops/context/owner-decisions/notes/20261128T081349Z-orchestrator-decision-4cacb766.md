---
id: 20261128T081349Z-orchestrator-decision-4cacb766
kind: decision
by: orchestrator
at: 2026-11-28T08:13:49.411Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - CAP-005
  - CAP-006
  - CAP-016
  - CAP-022
  - CAP-053
  - ADR-0017
  - ADR-0027
supersedes: 
seal: sha256:6469f3e70217ea736fe89ac75c533dc80704a00a561c2db490d5a9f93c673102
---

Owner decisions (fourth set), 2026-11-28. Human: Olger Oeselg (owner), 2026-11-28. Owner's words, verbatim: "confirm all four plans; private yes; cash A".

1. All four pending Workflow 04 step 15 moves confirmed: CAP-001 hand-off to the Architect, CAP-005 escalate to senior, CAP-006 senior re-plan, CAP-016 mid re-plan. Answer notes are filed in each ticket folder.
2. Interim "private": true in package.json: **yes** (Security/NFR A6 interim, Tech Lead note 20261127T233247Z-tech-lead-decision-73c928b7). Routing: BA/PM places the one-line change in a ticket (the Tech Lead suggested CAP-004 or a small chore ticket). CAP-053 is unchanged in scope.
3. SA-Q45 cash flag: **A**. The cash sleeve is flagged on drift under its normal bands (with ADR-0027 values, outside 3.75%-6.25%), as ADR-0017 decision 8 already says. Effect: CAP-022 criterion 8 stays as written and loses its open-question marker; CAP-013, CAP-014 and CAP-049 mention SA-Q45 as open and BA/PM updates those lines. No ADR change is needed.
