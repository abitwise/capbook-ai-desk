---
id: 20261214T082220Z-security-nfr-decision-9214c81f
kind: decision
by: security-nfr
at: 2026-12-14T08:22:20.209Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-sec
  - a4133a09
  - R62-2
  - NFR-10
  - NFR-14
  - 5e1168e7
  - 0b1eb78d
  - ef81c6ad
  - d2ba93e3
  - 1dec65f7
  - a9c95d2d
supersedes: 
seal: sha256:36d834bf11e93bebe9bdfbab3058b18d5d7b5c1c787ec557382c99e7d82fa009
---

# Security/NFR: CAP-083 PASS_WITH_RISKS; In Security/NFR -> Ready for UAT

Task cap083-sec, routing a4133a09. Product 78e02bd8 (`grugops/ticket-to-pr-CAP-083`) with QE b63492f0 (`grugops/qe-CAP-083`, 15 cases, which must merge with the ticket). Evidence is on this task's observation note. Inputs: Tech Lead a9c95d2d; engineer c74fb176 and 732fa4cf; Orchestrator gate 1dec65f7; QE ef81c6ad, d2ba93e3 and 0b1eb78d; CAP-062 Security 5e1168e7. The ticket's Scope and Out of scope are authoritative.

## Result: PASS_WITH_RISKS
**Required fixes: none.** Risks:
- S83-1 LOW: the reverse race is not pinned by a test. A recommended test is described on the observation note.
- S83-2 INFO: the count problem is told apart by its message prefix.
- S83-3 INFO: QE G-1 carried, `npm test` at b63492f0 UNKNOWN - verify; the batch gate covers it.

Nothing is at or above HIGH (block_on high).

## R62-2: closed
`<b>`'s count problem is now reported in both directions:
- after `<a>`'s read stopped (criteria 1 to 3);
- after `<a>`'s listing failed, the reverse race. This was red at base and is green at the candidate (my probe).

CAP-082's listing problem is still reported once, and it is no longer hidden behind a count problem (QE race, all 3 errnos).

## NFRs
- **NFR-10: PASS.** 2 of 2 stopped reads are reported, exit 2 holds, the path stays read-only, and the output is bounded at 402.
- **NFR-14 (output side): PASS.** The count message is fixed text plus two integers, and its bytes are unchanged.
- **isCountProblem: PASS.** Every field it reads is code-built. A candidate's `file` always contains `/`, so it can never match.

## Compliance
The change adds no new data to the output: only fixed text, counts and the folder name. CAP-062's C5 placement is unchanged. On those grounds I see no need for a Compliance Officer hand-off for this delta. The Orchestrator rules.

## Board
In Security/NFR -> Ready for UAT. The UAT Planner is next.
