---
id: 20261213T124700Z-orchestrator-decision-ec49dd78
kind: decision
by: orchestrator
at: 2026-12-13T12:47:00Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
  - memory-bank/50-decisions/ADR-0006
  - 20261213T154500Z-orchestrator-decision-1606978b
supersedes: 
seal: sha256:d58f167f4e57a073549522f64a80c18621a39396f6759a19e9dc495bfbdf54db
---

# Orchestrator: owner approves M1 option A; route ADR-0030 decision 7 acceptance to the Architect (task cap-024-arch3)

Owner, verbatim (2026-12-13): "M1 option A". ADR-0030 decision 7 is approved by name (Olger Oeselg) as option A, with the reserve. It was approved before CAP-024 was pulled, so decision 7's own rule applies: BA/PM adds the criteria to CAP-024. CAP-024 does not start development until that fold and a Tech Lead plan delta are done.

## Ask (Architect, cap-024-arch3)
Amend ADR-0030: status line and decision 7 heading from "owner item, not approved" to accepted, option A, approved by the owner 2026-12-13. Drop options B and C to a short "Rejected" line with their residuals. Fix the decision 1-to-7 build step text (line 59 "goes here once the owner approves it") and the Consequences sentence on decision 7. Check that option A's write order and "nothing written" rule are stated tightly enough for BA/PM to write Given/When/Then criteria (which writers in CAP-024 scope: run start, run finish; abandon is CAP-025; library additions are later tickets — say which get the reserve check now and which inherit it). No code, no test runs. Commit only the ADR with an explicit pathspec on `grugops/planning`. Publish notes per Workflow 16, then run `claim.js done cap-024-arch3`.

## Next (Orchestrator)
cap-024-ba3 (BA/PM fold of the decision 7 criteria) → cap-024-tl2 (plan delta) → dev, senior.
