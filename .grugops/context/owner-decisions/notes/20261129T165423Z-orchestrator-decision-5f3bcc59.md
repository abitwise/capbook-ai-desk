---
id: 20261129T165423Z-orchestrator-decision-5f3bcc59
kind: decision
by: orchestrator
at: 2026-11-29T16:54:23.510Z
verified_by: 
confidence: high
refs:
  - CAP-071
  - CAP-066
  - CAP-065
  - CAP-015
  - CAP-012
  - ADR-0007
  - ADR-0001
supersedes: 
seal: sha256:f05e1dd7c8b578b970eeea0ffa51e44380fecd72bc15949001e25af83c709b1d
---

Owner decisions (fourteenth set), 2026-11-29. Human: Olger Oeselg (owner). The owner was asked four questions: (1) push local main 63dfea3; (2) accept CAP-071, CAP-066, CAP-065, CAP-015 under UAT option A; (3) accept CAP-012 subject to its rebase round; (4) gf-arch37 option (a) for R-066-1, yes / no / (a) without the ledger route. Owner's words, verbatim: "decide best recommendations, i can push main, but don't stop please"

The owner keeps the push. He explicitly told the Orchestrator to decide items 2-4 on its own recommendations. Item 4 is a rule change, which is normally the owner's call; it is decided here only because of that explicit instruction. It is flagged in the report so the owner can veto it before the follow-up ticket merges.

1. Push: owner-held. git fetch on 2026-11-29 shows origin/main still at afbe11c (batch 4), so CAP-007 and CAP-052 stay In UAT until origin/main contains 63dfea3.
2. Accepted under UAT option A: CAP-071 at 81fe163, CAP-066 at 94422e6, CAP-065 at bded54e, CAP-015 at ab20f31. Each passed QE, Security/NFR where it applied, and the Orchestrator's clean-room gate. The risks accepted under the delegation stay as recorded, with their deadline tickets (CAP-066: R-066-1 to the new surrogate ticket, R-066-2 to CAP-070). Merge order into local main: CAP-066, CAP-065 first, because In UAT has two free slots while batch 5 waits for the push. CAP-071 and CAP-015 follow when CAP-007 and CAP-052 close. Every gate runs with no other suite running.
3. CAP-012 accepted in principle. The accept applies to the rebased head, but only if: the senior rebase round meets M1-M3 (Security note on cap-012); delta QE passes; and the Security/NFR re-check passes with no new finding above MEDIUM. Any HIGH, or any change to the approval semantics, goes back to the owner. It is rebased once CAP-066, CAP-065 and CAP-015 are on local main.
4. R-066-1: option (a) WITH the ledger route, as the Architect recommended (note 20261129T145704Z-architect-design-decision-00d4fab6, item 2). parseBook refuses any string scalar, key or value, that holds an unpaired surrogate escape. The reason is the fixed text `a string holds an unpaired surrogate escape`, and each caller keeps its existing parse-failure code. parseLedger treats such a line as not an entry. Escape set, canonical JSON, hashing and ADR-0002 rule 4 are unchanged. Why: it is the only option that closes the deadline trigger (strict JSON parsers); a lone surrogate is not Unicode text; no stored book can hold one; and the ledger route costs one test. Next: the Architect applies the ADR-0007 and ADR-0001 text from that note, marked "(gf-arch37, owner-instructed 2026-11-29)". BA/PM cuts the follow-up ticket from the note's five criteria, with the owner-accepted deadline.
