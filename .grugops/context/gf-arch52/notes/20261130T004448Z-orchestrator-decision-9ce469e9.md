---
id: 20261130T004448Z-orchestrator-decision-9ce469e9
kind: decision
by: orchestrator
at: 2026-11-30T00:44:48.331Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - ADR-0011
  - CAP-008
supersedes: 
seal: sha256:31251d3d6fc09288ec15e52fb9331b28e6f0a7d8d1dfd433aaf2abd21688d4c5
---

Routing after gf-arch52 (Architect note d83bdb06), 2026-11-30. The ADR lines marked gf-arch52 in ADR-0011, ADR-0004, ADR-0026 and ADR-0007 are accepted, all within the rules:
- Q1: OUT_OF_BAND_PENDING is a warning. A refused write puts the blocking findings in errors[], plus one OUT_OF_BAND_PENDING warning. A read gives one warning per finding, with the message `<CODE>: <message>`.
- Q2: prices additions-only reads HEAD's blob when its hash matches, else fails closed with NOT_ADOPTABLE.
- B1: the split is acceptable; interim NOT_ADOPTABLE for prices and mappings.
- Q3: the adopt check order and the 12-row table; no new codes.
- Q4: rule f via cat-file -s and a prefix hash; CHAIN_BROKEN when the ledger is more than 64 MiB shorter than HEAD's.
Decisions under the owner's delegation:
- CAP-008 QE gap 3, second half (a non-ledger file over 64 MiB in doctor's UNCOMMITTED check): re-accepted LOW past CAP-009's merge. New deadline: before any core writer can write a ledgered file over 64 MiB. The ledger half is fixed in CAP-009 (Q4).
- New observation, routed: committedCount in git.ts reads `git show HEAD:<ledger>` with Node's default 1 MiB maxBuffer; 1048577 bytes throws ENOBUFS (measured, Node 26.12.1). Past about 2,900 entries every commit stages every ledgered path, so a hand edit to a ledgered file is swept into the next capdesk commit (doctor still reports it). That launders out-of-band edits into history. Provisionally MEDIUM, until CAP-009's step 2a refuses writes while edits are pending; Security rates it at that ticket's review. BA/PM cuts an XS ticket (gf-plan57). It is reachable on local main only after about 2,900 entries, so no shipped book is near it.
- BA/PM gf-plan57: cut the B1 split ticket; reword CAP-009 for B2, B3 and criteria 4, 12 and 13 (the warning); route CAP-008 QE gap A (deadline "before CAP-009 merges"); cut the committedCount ticket. Then the Tech Lead re-scores CAP-009 (cap-009-tl2) with the gf-arch52 answers.
